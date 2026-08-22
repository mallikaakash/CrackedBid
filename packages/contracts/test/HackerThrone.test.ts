import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { HackerThrone } from "../typechain-types";

const id = (handle: string) => ethers.keccak256(ethers.toUtf8Bytes(handle));

// Deploy defaults mirroring scripts/deploy.ts
const SEASON = 21_600n; // 6h
const RAKE = 300n; // 3%
const DEVFEE = 200n; // 2%
const THRONE_DEV = 6000n; // 60/40 dev/backer
const MININC = 500n; // 5%
const RPS = ethers.parseEther("0.001");
const BPS = 10_000n;

async function deploy(potSeed = 0n) {
  const [owner, alice, bob, carol, dave] = await ethers.getSigners();
  const Throne = await ethers.getContractFactory("HackerThrone");
  const throne = (await Throne.deploy(SEASON, RAKE, DEVFEE, THRONE_DEV, MININC, RPS, {
    value: potSeed,
  })) as unknown as HackerThrone;
  await throne.waitForDeployment();
  return { throne, owner, alice, bob, carol, dave };
}

// stake kept from a bid after rake + devFee are skimmed
const keptFromBid = (bid: bigint) => bid - (bid * RAKE) / BPS - (bid * DEVFEE) / BPS;

describe("HackerThrone", () => {
  describe("profiles", () => {
    it("claims a profile once, rejects double-claim and zero id", async () => {
      const { throne, alice, bob } = await deploy();
      const hid = id("alice");
      await expect(throne.connect(alice).claimProfile("alice"))
        .to.emit(throne, "ProfileClaimed")
        .withArgs(hid, alice.address, "alice");
      const h = await throne.getHacker(hid);
      expect(h.dev).to.equal(alice.address);
      expect(h.exists).to.equal(true);
      await expect(throne.connect(bob).claimProfile("alice")).to.be.revertedWith("claimed");
      await expect(throne.connect(alice).claimProfile("")).to.be.revertedWith("bad handle");
    });
  });

  describe("backing & outbidding", () => {
    it("splits a bid into rake, dev fee and refundable stake", async () => {
      const { throne, alice, bob } = await deploy();
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");

      const bid = ethers.parseEther("1");
      await throne.connect(bob).back(hid, { value: bid });

      const h = await throne.getHacker(hid);
      expect(h.topBacker).to.equal(bob.address);
      expect(h.topAmount).to.equal(keptFromBid(bid));
      // pot got the rake; dev (alice) got the dev fee credited to pending
      expect(await throne.potBalance()).to.equal((bid * RAKE) / BPS);
      expect(await throne.pending(alice.address)).to.equal((bid * DEVFEE) / BPS);
    });

    it("refunds the outbid backer their full stake (pull)", async () => {
      const { throne, alice, bob, carol } = await deploy();
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");

      await throne.connect(bob).back(hid, { value: ethers.parseEther("1") });
      const bobStake = keptFromBid(ethers.parseEther("1"));

      await throne.connect(carol).back(hid, { value: ethers.parseEther("2") });

      // bob is owed at least his full stake back (plus any throne reward he
      // earned from the rake-funded pot while briefly holding #1)
      const owed = await throne.pending(bob.address);
      expect(owed).to.be.greaterThanOrEqual(bobStake);
      const h = await throne.getHacker(hid);
      expect(h.topBacker).to.equal(carol.address);

      // bob is no longer champion backer, so `owed` is stable; withdraw pays it
      await expect(throne.connect(bob).withdraw())
        .to.emit(throne, "Withdrawn")
        .withArgs(bob.address, owed);
      expect(await throne.pending(bob.address)).to.equal(0);
    });

    it("rejects a bid that does not beat the current backing + min increment", async () => {
      const { throne, alice, bob, carol } = await deploy();
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");
      await throne.connect(bob).back(hid, { value: ethers.parseEther("1") });

      // barely-higher bid whose kept stake fails the 5% increment
      await expect(
        throne.connect(carol).back(hid, { value: ethers.parseEther("1.01") })
      ).to.be.revertedWith("bid too low");
    });

    it("reports minBidToOutbid such that the next bid just succeeds", async () => {
      const { throne, alice, bob, carol } = await deploy();
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");
      await throne.connect(bob).back(hid, { value: ethers.parseEther("1") });

      const need = await throne.minBidToOutbid(hid);
      await expect(throne.connect(carol).back(hid, { value: need })).to.not.be.reverted;
      const h = await throne.getHacker(hid);
      expect(h.topBacker).to.equal(carol.address);
    });

    it("rejects backing an unclaimed profile", async () => {
      const { throne, bob } = await deploy();
      await expect(
        throne.connect(bob).back(id("ghost"), { value: ethers.parseEther("1") })
      ).to.be.revertedWith("no profile");
    });
  });

  describe("the throne", () => {
    it("crowns the highest-backed hacker as champion", async () => {
      const { throne, alice, bob, carol, dave } = await deploy();
      const a = id("alice");
      const b = id("bob");
      await throne.connect(alice).claimProfile("alice");
      await throne.connect(bob).claimProfile("bob");

      await throne.connect(carol).back(a, { value: ethers.parseEther("1") });
      let champ = await throne.getChampion();
      expect(champ.hackerId).to.equal(a);
      expect(champ.dev).to.equal(alice.address);
      expect(champ.backer).to.equal(carol.address);

      // dave backs bob higher -> throne changes hands
      await throne.connect(dave).back(b, { value: ethers.parseEther("2") });
      champ = await throne.getChampion();
      expect(champ.hackerId).to.equal(b);
      expect(champ.dev).to.equal(bob.address);
      expect(champ.backer).to.equal(dave.address);
    });

    it("streams pot rewards to the champion dev and backer over time", async () => {
      const { throne, owner, alice, bob } = await deploy();
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");
      await throne.fund({ value: ethers.parseEther("10") });

      // bob backs alice -> alice on the throne; lastAccrual is set at this block
      await throne.connect(bob).back(hid, { value: ethers.parseEther("1") });
      const t1 = await time.latest();

      // settle exactly 100s later (deterministic — no extra-block drift)
      await time.setNextBlockTimestamp(t1 + 100);
      await throne.settle();

      const reward = 100n * RPS;
      const devReward = (reward * THRONE_DEV) / BPS;
      const backerReward = reward - devReward;

      // pending includes alice's earlier dev fee from the bid
      const devFeeFromBid = (ethers.parseEther("1") * DEVFEE) / BPS;
      expect(await throne.pending(alice.address)).to.equal(devReward + devFeeFromBid);
      expect(await throne.pending(bob.address)).to.equal(backerReward);
    });

    it("previewPending shows live unsettled earnings", async () => {
      const { throne, alice, bob } = await deploy();
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");
      await throne.fund({ value: ethers.parseEther("10") });
      await throne.connect(bob).back(hid, { value: ethers.parseEther("1") });

      await time.increase(50);
      // no settle() call — previewPending should still reflect ~50s of accrual
      const preview = await throne.previewPending(bob.address);
      const backerReward = (50n * RPS * (BPS - THRONE_DEV)) / BPS;
      // allow the +1s the view may see from the next block timestamp
      expect(preview).to.be.greaterThanOrEqual(backerReward);
    });

    it("clamps rewards to the pot balance", async () => {
      const { throne, alice, bob } = await deploy(); // no pot seed
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");
      await throne.connect(bob).back(hid, { value: ethers.parseEther("1") });
      const potFromRake = (ethers.parseEther("1") * RAKE) / BPS;

      await time.increase(10_000); // would earn far more than the pot holds
      await throne.settle();

      // dev's throne reward is capped: total credited <= devFee + pot (dev share)
      // simplest invariant: contract never owes more than it holds
      const totalPending =
        (await throne.pending(alice.address)) + (await throne.pending(bob.address));
      const stake = keptFromBid(ethers.parseEther("1"));
      const bal = await ethers.provider.getBalance(await throne.getAddress());
      expect(totalPending + stake).to.be.lessThanOrEqual(bal);
    });
  });

  describe("season end", () => {
    it("mints soulbound Champion + Kingmaker badges and blocks transfer", async () => {
      const { throne, owner, alice, bob } = await deploy();
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");
      await throne.fund({ value: ethers.parseEther("5") });
      await throne.connect(bob).back(hid, { value: ethers.parseEther("1") });

      // a non-owner cannot end the season before time is up
      await expect(throne.connect(bob).endSeason()).to.be.revertedWith("not over");
      await time.increase(Number(SEASON) + 1);

      await expect(throne.endSeason()).to.emit(throne, "SeasonEnded");
      expect(await throne.ended()).to.equal(true);

      const badge = await ethers.getContractAt("ChampionBadge", await throne.badge());
      expect(await badge.ownerOf(1)).to.equal(alice.address); // champion dev
      expect(await badge.ownerOf(2)).to.equal(bob.address); // kingmaker

      await expect(
        badge.connect(alice).transferFrom(alice.address, bob.address, 1)
      ).to.be.revertedWith("ChampionBadge: soulbound, non-transferable");
    });

    it("blocks backing after the season ends", async () => {
      const { throne, alice, bob } = await deploy();
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");
      await time.increase(Number(SEASON) + 1);
      await expect(
        throne.connect(bob).back(hid, { value: ethers.parseEther("1") })
      ).to.be.revertedWith("season over");
    });
  });

  describe("solvency", () => {
    it("never owes more MON than it holds across a bidding war", async () => {
      const { throne, alice, bob, carol, dave, owner } = await deploy();
      const hid = id("alice");
      await throne.connect(alice).claimProfile("alice");
      await throne.fund({ value: ethers.parseEther("3") });

      const bids = [
        [bob, "1"],
        [carol, "2"],
        [dave, "4"],
        [bob, "8"],
      ] as const;
      for (const [who, amt] of bids) {
        await throne.connect(who).back(hid, { value: ethers.parseEther(amt) });
        await time.increase(30);
      }
      await throne.settle();

      const addrs = [alice, bob, carol, dave].map((s) => s.address);
      let owed = 0n;
      for (const a of addrs) owed += await throne.pending(a);
      const currentStake = (await throne.getHacker(hid)).topAmount;
      const bal = await ethers.provider.getBalance(await throne.getAddress());
      expect(owed + currentStake).to.be.lessThanOrEqual(bal);
    });
  });
});
