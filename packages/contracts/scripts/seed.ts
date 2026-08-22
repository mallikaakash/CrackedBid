import { ethers } from "hardhat";

/**
 * Seeds a freshly deployed HackerThrone so the leaderboard isn't empty at demo
 * time: claims a few profiles, funds the pot, and places small backings so
 * there's a live champion + ranking. Total spend is tiny (< 0.1 MON).
 *
 * Idempotent + resumable: skips profiles already claimed, only funds an empty
 * pot, and only backs hackers that have no backing yet — so you can safely
 * re-run it if a tx fails midway.
 *
 * Explicit gas limits are set on every write: Monad's eth_estimateGas can come
 * back too tight for the heavier code paths (champion changes), and ethers adds
 * no buffer, so a bare estimate occasionally reverts with out-of-gas. Unused gas
 * is refunded, so over-provisioning is free.
 *
 * Usage (from packages/contracts):
 *   THRONE_ADDRESS=0x... pnpm hardhat run scripts/seed.ts --network monadTestnet
 */
const GAS = { claim: 300_000n, fund: 120_000n, back: 500_000n };

async function main() {
  const throneAddr = process.env.THRONE_ADDRESS;
  if (!throneAddr) throw new Error("Set THRONE_ADDRESS to the deployed contract");

  const handles = (process.env.SEED_HANDLES || "gakonst,transmissions11,vectorized")
    .split(",")
    .map((h) => h.trim().replace(/^@/, "").toLowerCase())
    .filter(Boolean);

  const [signer] = await ethers.getSigners();
  const throne = await ethers.getContractAt("HackerThrone", throneAddr, signer);
  const idOf = (h: string) => ethers.keccak256(ethers.toUtf8Bytes(h));

  console.log(`Seeding ${throneAddr} as ${signer.address}`);

  // 1. claim profiles (skip any already claimed)
  for (const h of handles) {
    const info = await throne.getHacker(idOf(h));
    if (info.exists) {
      console.log(`  @${h} already claimed — skip`);
      continue;
    }
    await (await throne.claimProfile(h, { gasLimit: GAS.claim })).wait();
    console.log(`  claimed @${h}`);
  }

  // 2. fund the pot so the throne streams (only if empty)
  const pot = await throne.potBalance();
  if (pot === 0n) {
    const potSeed = ethers.parseEther(process.env.SEED_POT_MON || "0.02");
    await (await throne.fund({ value: potSeed, gasLimit: GAS.fund })).wait();
    console.log(`  funded pot with ${ethers.formatEther(potSeed)} MON`);
  } else {
    console.log(`  pot already ${ethers.formatEther(pot)} MON — skip funding`);
  }

  // 3. place small backings so there's a champion + ranking. Increasing amounts
  //    -> the last handle ends up on the Throne. Skip any already backed.
  const bids = ["0.01", "0.02", "0.03"];
  for (let i = 0; i < handles.length; i++) {
    const h = handles[i];
    const info = await throne.getHacker(idOf(h));
    if (info.topAmount > 0n) {
      console.log(`  @${h} already backed (${ethers.formatEther(info.topAmount)} MON) — skip`);
      continue;
    }
    const value = ethers.parseEther(bids[i] ?? "0.01");
    await (await throne.back(idOf(h), { value, gasLimit: GAS.back })).wait();
    console.log(`  backed @${h} with ${ethers.formatEther(value)} MON`);
  }

  const champ = await throne.getChampion();
  const champHandle = handles.find((h) => idOf(h) === champ.hackerId);
  console.log(`\nDone. Champion: @${champHandle ?? "?"} with ${ethers.formatEther(champ.amount)} MON backing.`);
  console.log("Backings are refundable — outbidding a hacker returns the previous stake.");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
