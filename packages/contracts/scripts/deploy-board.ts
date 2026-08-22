import { ethers, network } from "hardhat";

/** Deploys HackerBoard (pure-tipping model + prize pool). */
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Network:  ${network.name}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Balance:  ${ethers.formatEther(await ethers.provider.getBalance(deployer.address))} MON`);

  const seasonDuration = BigInt(process.env.SEASON_DURATION ?? 21600); // 6h
  const poolSeed = ethers.parseEther(process.env.POOL_SEED_MON ?? "1");

  const Board = await ethers.getContractFactory("HackerBoard");
  const board = await Board.deploy(seasonDuration, { value: poolSeed });
  await board.waitForDeployment();

  const boardAddr = await board.getAddress();
  const badgeAddr = await board.badge();
  const deployBlock = (await board.deploymentTransaction()?.wait())?.blockNumber ?? 0;

  console.log("\n=== Deployed ===");
  console.log(`HackerBoard:   ${boardAddr}`);
  console.log(`ChampionBadge: ${badgeAddr}`);
  console.log(`Deploy block:  ${deployBlock}`);
  console.log(`Pool seed:     ${ethers.formatEther(poolSeed)} MON`);
  console.log(`Season ends:   ${new Date(Number(await board.seasonEnd()) * 1000).toISOString()}`);
  console.log(`Explorer:      https://testnet.monadexplorer.com/address/${boardAddr}`);
  console.log("\nAdd to apps/web/.env.local:");
  console.log(`NEXT_PUBLIC_BOARD_ADDRESS=${boardAddr}`);
  console.log(`NEXT_PUBLIC_BADGE_ADDRESS=${badgeAddr}`);
  console.log(`NEXT_PUBLIC_DEPLOY_BLOCK=${deployBlock}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
