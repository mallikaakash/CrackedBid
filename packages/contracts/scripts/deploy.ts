import { ethers, network } from "hardhat";

/**
 * Deploys HackerThrone (which deploys its own ChampionBadge) with sensible
 * Monad Blitz defaults. Configure via env: SEASON_DURATION, POT_SEED_MON.
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Network:  ${network.name}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Balance:  ${ethers.formatEther(balance)} MON`);

  const seasonDuration = BigInt(process.env.SEASON_DURATION ?? 21600); // 6h
  const rakeBps = 300n; // 3% of each bid to the pot
  const devFeeBps = 200n; // 2% of each bid to the dev
  const throneDevShareBps = 6000n; // throne stream: 60% dev / 40% backer
  const minIncrementBps = 500n; // must beat current backing by >= 5%

  // Distribute a nominal reward over the season so the throne always streams
  // something once the pot is funded. Rate is clamped to the live pot balance.
  const rewardPerSecond = ethers.parseEther("0.001"); // 0.001 MON/s ceiling

  const potSeed = ethers.parseEther(process.env.POT_SEED_MON ?? "0");

  const Throne = await ethers.getContractFactory("HackerThrone");
  const throne = await Throne.deploy(
    seasonDuration,
    rakeBps,
    devFeeBps,
    throneDevShareBps,
    minIncrementBps,
    rewardPerSecond,
    { value: potSeed }
  );
  await throne.waitForDeployment();

  const throneAddr = await throne.getAddress();
  const badgeAddr = await throne.badge();
  const deployReceipt = await throne.deploymentTransaction()?.wait();
  const deployBlock = deployReceipt?.blockNumber ?? 0;

  console.log("\n=== Deployed ===");
  console.log(`HackerThrone:  ${throneAddr}`);
  console.log(`ChampionBadge: ${badgeAddr}`);
  console.log(`Deploy block:  ${deployBlock}`);
  console.log(`Season ends:   ${new Date(Number(await throne.seasonEnd()) * 1000).toISOString()}`);
  console.log(`Pot seed:      ${ethers.formatEther(potSeed)} MON`);
  console.log(`Explorer:      https://testnet.monadexplorer.com/address/${throneAddr}`);
  console.log("\nAdd to apps/web/.env.local:");
  console.log(`NEXT_PUBLIC_THRONE_ADDRESS=${throneAddr}`);
  console.log(`NEXT_PUBLIC_BADGE_ADDRESS=${badgeAddr}`);
  console.log(`NEXT_PUBLIC_DEPLOY_BLOCK=${deployBlock}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
