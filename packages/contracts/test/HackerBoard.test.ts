import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { HackerBoard } from "../typechain-types";

const SEASON = 3600n;
const E = (n: string) => ethers.parseEther(n);
const id = (h: string) => ethers.keccak256(ethers.toUtf8Bytes(h));

async function deploy(poolSeed = 0n) {
  const [owner, alice, bob, carol, dave, eve] = await ethers.getSigners();
  const Board = await ethers.getContractFactory("HackerBoard");
  const board = (await Board.deploy(SEASON, { value: poolSeed })) as unknown as HackerBoard;
  await board.waitForDeployment();
  return { board, owner, alice, bob, carol, dave, eve };
}

describe("HackerBoard", () => {
  it("claims profiles and enumerates them", async () => {
    const { board, alice } = await deploy();
    await expect(board.connect(alice).claimProfile("alice"))
      .to.emit(board, "ProfileClaimed")
      .withArgs(id("alice"), alice.address, "alice");
    expect(await board.hackerCount()).to.equal(1);
    await expect(board.connect(alice).claimProfile("alice")).to.be.revertedWith("claimed");
    await expect(board.connect(alice).claimProfile("")).to.be.revertedWith("bad handle");
  });

  it("community backing goes straight to the hacker's wallet", async () => {
    const { board, alice, bob } = await deploy();
    await board.connect(alice).claimProfile("alice");

    const before = await ethers.provider.getBalance(alice.address);
    await board.connect(bob).back(id("alice"), { value: E("2") });
    const after = await ethers.provider.getBalance(alice.address);

    expect(after - before).to.equal(E("2")); // alice received it directly
    const h = await board.getHacker(id("alice"));
    expect(h.backing).to.equal(E("2"));
    expect(h.communityBacking).to.equal(E("2"));
    expect(h.selfStake).to.equal(0);
    expect(h.backerCount).to.equal(1);
    // pool untouched by community backing
    expect(await board.prizePool()).to.equal(0);
  });

  it("counts distinct backers only once", async () => {
    const { board, alice, bob } = await deploy();
    await board.connect(alice).claimProfile("alice");
    await board.connect(bob).back(id("alice"), { value: E("1") });
    await board.connect(bob).back(id("alice"), { value: E("1") });
    const h = await board.getHacker(id("alice"));
    expect(h.backerCount).to.equal(1);
    expect(h.backing).to.equal(E("2"));
  });

  it("self-stake goes to the owner wallet, not back to the hacker or the pool", async () => {
    const { board, owner, alice } = await deploy();
    await board.connect(alice).claimProfile("alice");

    const ownerBefore = await ethers.provider.getBalance(owner.address);
    const poolBefore = await board.prizePool();
    // alice sends the tx (pays gas), owner just receives — clean delta
    await board.connect(alice).back(id("alice"), { value: E("3") });

    expect((await ethers.provider.getBalance(owner.address)) - ownerBefore).to.equal(E("3"));
    expect(await board.prizePool()).to.equal(poolBefore); // pool untouched

    const h = await board.getHacker(id("alice"));
    expect(h.selfStake).to.equal(E("3"));
    expect(h.backing).to.equal(E("3"));
    expect(h.communityBacking).to.equal(0);
    expect(h.backerCount).to.equal(0); // self-stake is not a community backer
  });

  it("rejects backing an unclaimed profile and zero-value", async () => {
    const { board, bob, alice } = await deploy();
    await expect(board.connect(bob).back(id("ghost"), { value: E("1") })).to.be.revertedWith("no profile");
    await board.connect(alice).claimProfile("alice");
    await expect(board.connect(bob).back(id("alice"), { value: 0 })).to.be.revertedWith("no value");
  });

  it("pays the top 10 by backing with the decay schedule and mints the badge", async () => {
    const { board, owner, alice, bob, carol, dave } = await deploy(E("10"));
    // pool = 10 MON seeded
    await board.connect(alice).claimProfile("alice");
    await board.connect(bob).claimProfile("bob");
    await board.connect(carol).claimProfile("charlie");

    // backing: alice 5 (community), bob 3, charlie 1 -> ranks a > b > c
    await board.connect(dave).back(id("alice"), { value: E("5") });
    await board.connect(dave).back(id("bob"), { value: E("3") });
    await board.connect(dave).back(id("charlie"), { value: E("1") });

    await time.increase(Number(SEASON) + 1);
    await expect(board.finalize()).to.emit(board, "Finalized");
    expect(await board.finalized()).to.equal(true);

    // pool 10 -> #1 30% = 3, #2 20% = 2, #3 14% = 1.4
    expect(await board.pending(alice.address)).to.equal(E("3"));
    expect(await board.pending(bob.address)).to.equal(E("2"));
    expect(await board.pending(carol.address)).to.equal(E("1.4"));

    const badge = await ethers.getContractAt("ChampionBadge", await board.badge());
    expect(await badge.ownerOf(1)).to.equal(alice.address); // #1

    // winner withdraws
    await expect(board.connect(alice).withdraw())
      .to.emit(board, "Withdrawn")
      .withArgs(alice.address, E("3"));
  });

  it("blocks backing after finalize and blocks double finalize", async () => {
    const { board, owner, alice, bob } = await deploy(E("1"));
    await board.connect(alice).claimProfile("alice");
    await board.connect(bob).back(id("alice"), { value: E("1") });
    await board.finalize(); // owner can finalize early
    await expect(board.connect(bob).back(id("alice"), { value: E("1") })).to.be.revertedWith("closed");
    await expect(board.finalize()).to.be.revertedWith("done");
  });

  it("non-owner cannot finalize before the season ends", async () => {
    const { board, alice } = await deploy();
    await board.connect(alice).claimProfile("alice");
    await expect(board.connect(alice).finalize()).to.be.revertedWith("not over");
  });

  it("stays solvent: never pays out more than the pool", async () => {
    const { board, owner, alice, bob, carol, dave, eve } = await deploy(E("5"));
    for (const [s, h] of [[alice, "alice"], [bob, "bob"], [carol, "charlie"]] as const) {
      await board.connect(s).claimProfile(h);
    }
    await board.connect(dave).back(id("alice"), { value: E("4") });
    await board.connect(eve).back(id("bob"), { value: E("2") });
    await board.connect(alice).back(id("alice"), { value: E("1") }); // self-stake -> owner wallet

    await time.increase(Number(SEASON) + 1);
    await board.finalize();

    let owed = 0n;
    for (const a of [alice, bob, carol]) owed += await board.pending(a.address);
    const bal = await ethers.provider.getBalance(await board.getAddress());
    expect(owed).to.be.lessThanOrEqual(bal);
  });
});
