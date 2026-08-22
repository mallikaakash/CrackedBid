import { parseEther } from "viem";
import type { HackerRow, BoardState, HackerCard } from "./types";

const addr = (n: number) => (`0x${n.toString(16).padStart(40, "0")}`) as `0x${string}`;
const id = (h: string) =>
  (`0x${Buffer.from(h).toString("hex").padStart(64, "0").slice(0, 64)}`) as `0x${string}`;

const spark = (seed: number) =>
  Array.from({ length: 30 }, (_, i) => Math.max(0, Math.round(4 + 5 * Math.sin(i / 3 + seed) + (i % 4))));

const card = (handle: string, name: string, summary: string, tags: string[], seed: number): HackerCard => ({
  handle,
  name,
  summary,
  tags,
  source: "demo",
  activity: spark(seed),
  metrics: [
    { key: "momentum", label: "Momentum", value: `${(2 + seed).toFixed(1)}×`, emoji: "🔥", hint: "vs baseline" },
    { key: "streak", label: "Ship streak", value: `${9 + seed}d`, emoji: "⚡" },
    { key: "polyglot", label: "Polyglot", value: `${4 + seed}`, emoji: "🌐", hint: "languages" },
    { key: "stars", label: "Star gravity", value: `${(seed + 1) * 1.2}k`, emoji: "⭐" },
  ],
  stats: { publicRepos: 40 + seed * 10, followers: 400 * (seed + 1), totalStars: 1000 * (seed + 1), accountAgeYears: 4 + seed },
});

export const demoRows: HackerRow[] = [
  {
    hackerId: id("alice"), handle: "alice", dev: addr(0xa11ce),
    backing: parseEther("12.4"), selfStake: parseEther("2"), communityBacking: parseEther("10.4"), backerCount: 8,
    card: card("alice", "Alice Zhang", "Ships ZK circuits & account-abstraction wallets; core dev on a Monad DeFi SDK.", ["solidity", "zk", "rust"], 2),
  },
  {
    hackerId: id("bob"), handle: "bob", dev: addr(0xb0b),
    backing: parseEther("8.2"), selfStake: parseEther("1"), communityBacking: parseEther("7.2"), backerCount: 3,
    card: card("bob", "Bob Builder", "Full-stack degen; maintains a wallet connector used by 400+ repos.", ["typescript", "viem", "foundry"], 1),
  },
  {
    hackerId: id("charlie"), handle: "charlie", dev: addr(0xc4a121e),
    backing: parseEther("5.1"), selfStake: parseEther("0.5"), communityBacking: parseEther("4.6"), backerCount: 11,
    card: card("charlie", "Charlie Ops", "Auditor turned builder; 12 audit reports, gnarly gas-golf optimizations.", ["security", "yul", "defi"], 0),
  },
];

export const demoBoard: BoardState = {
  rows: demoRows,
  prizePool: parseEther("1420"),
  seasonEnd: Math.floor(Date.now() / 1000) + 6 * 3600,
  finalized: false,
  demo: true,
};
