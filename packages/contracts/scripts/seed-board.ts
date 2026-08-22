import { ethers } from "hardhat";

/**
 * Seeds a freshly deployed HackerBoard so the leaderboard isn't empty at demo
 * time. With a single deployer key we can only self-stake the profiles we claim
 * (self-stake → prize pool, and it ranks them) — real community backing happens
 * live during the demo from other wallets. Idempotent + tiny spend (< 0.1 MON).
 *
 * Usage:  BOARD_ADDRESS=0x... pnpm hardhat run scripts/seed-board.ts --network monadTestnet
 */
const GAS = { claim: 300_000n, back: 300_000n };

async function main() {
  const boardAddr = process.env.BOARD_ADDRESS;
  if (!boardAddr) throw new Error("Set BOARD_ADDRESS to the deployed contract");

  const handles = (process.env.SEED_HANDLES || "gakonst,transmissions11,vectorized")
    .split(",")
    .map((h) => h.trim().replace(/^@/, "").toLowerCase())
    .filter(Boolean);

  const [signer] = await ethers.getSigners();
  const board = await ethers.getContractAt("HackerBoard", boardAddr, signer);
  const idOf = (h: string) => ethers.keccak256(ethers.toUtf8Bytes(h));

  console.log(`Seeding ${boardAddr} as ${signer.address}`);

  for (const h of handles) {
    const info = await board.getHacker(idOf(h));
    if (info.exists) {
      console.log(`  @${h} already claimed — skip`);
      continue;
    }
    await (await board.claimProfile(h, { gasLimit: GAS.claim })).wait();
    console.log(`  claimed @${h}`);
  }

  // Increasing self-stakes so there's a starting ranking (and it seeds the pool).
  const stakes = ["0.01", "0.02", "0.03"];
  for (let i = 0; i < handles.length; i++) {
    const h = handles[i];
    const info = await board.getHacker(idOf(h));
    if (info.backing > 0n) {
      console.log(`  @${h} already has backing — skip`);
      continue;
    }
    const value = ethers.parseEther(stakes[i] ?? "0.01");
    await (await board.back(idOf(h), { value, gasLimit: GAS.back })).wait();
    console.log(`  @${h} self-staked ${ethers.formatEther(value)} MON (→ pool)`);
  }

  console.log(`\nDone. Pool: ${ethers.formatEther(await board.prizePool())} MON, ${await board.hackerCount()} hackers.`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
