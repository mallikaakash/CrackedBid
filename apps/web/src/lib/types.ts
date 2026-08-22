export type HackerCard = {
  handle: string;
  name?: string;
  avatarUrl?: string;
  bio?: string;
  xHandle?: string;
  summary: string; // one-line narrative
  tags: string[]; // skills / interests
  metrics: HackerMetric[]; // headline stat tiles
  activity: number[]; // ~30-day daily activity for the sparkline
  stats: {
    publicRepos?: number;
    followers?: number;
    totalStars?: number;
    topLanguages?: string[];
    accountAgeYears?: number;
  };
  source: "github" | "github+ai" | "demo";
};

export type HackerMetric = {
  key: string;
  label: string;
  value: string; // display value, e.g. "3.4×", "7", "1.2k"
  emoji: string;
  hint?: string; // tooltip / sub-label
};

export type HackerRow = {
  hackerId: `0x${string}`;
  handle: string;
  dev: `0x${string}`;
  backing: bigint; // total that ranks them
  selfStake: bigint; // conviction (→ owner wallet)
  communityBacking: bigint; // patronage (→ their wallet)
  backerCount: number;
  card?: HackerCard;
};

export type BoardState = {
  rows: HackerRow[];
  prizePool: bigint;
  seasonEnd: number;
  finalized: boolean;
  demo: boolean;
};
