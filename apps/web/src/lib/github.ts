import type { HackerCard, HackerMetric } from "./types";

const GH = "https://api.github.com";

function headers(): HeadersInit {
  const h: HeadersInit = { Accept: "application/vnd.github+json", "User-Agent": "monad-hackers" };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

type GhUser = {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  created_at: string;
};
type GhRepo = {
  fork: boolean;
  stargazers_count: number;
  language: string | null;
  topics?: string[];
  created_at: string;
};
type GhEvent = { created_at: string };

const INTEREST = [
  "solidity", "rust", "zk", "defi", "nft", "evm", "foundry", "hardhat", "wagmi", "viem",
  "account-abstraction", "security", "audit", "yul", "cryptography", "monad", "ethereum",
  "typescript", "go", "python", "web3", "rollup",
];

export type GithubResult =
  | { ok: true; card: HackerCard }
  | { ok: false; status: number; message: string };

export async function fetchGithubCard(rawHandle: string, xHandle?: string): Promise<GithubResult> {
  const handle = rawHandle.trim().replace(/^@/, "");
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(handle)) {
    return { ok: false, status: 400, message: "Invalid GitHub handle" };
  }

  const userRes = await fetch(`${GH}/users/${handle}`, { headers: headers(), cache: "no-store" });
  if (!userRes.ok) {
    return { ok: false, status: userRes.status, message: `GitHub lookup failed (${userRes.status})` };
  }
  const user = (await userRes.json()) as GhUser;

  const [repos, events] = await Promise.all([
    fetch(`${GH}/users/${handle}/repos?sort=pushed&per_page=100`, { headers: headers(), cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<GhRepo[]>) : []))
      .catch(() => [] as GhRepo[]),
    fetch(`${GH}/users/${handle}/events/public?per_page=100`, { headers: headers(), cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<GhEvent[]>) : []))
      .catch(() => [] as GhEvent[]),
  ]);

  const owned = repos.filter((r) => !r.fork);
  const totalStars = owned.reduce((s, r) => s + (r.stargazers_count || 0), 0);

  const langCount = new Map<string, number>();
  const topics = new Set<string>();
  for (const r of owned) {
    if (r.language) langCount.set(r.language, (langCount.get(r.language) ?? 0) + 1);
    for (const t of r.topics ?? []) topics.add(t.toLowerCase());
  }
  const topLanguages = [...langCount.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l).slice(0, 4);
  const tags = [
    ...new Set([...topLanguages.map((l) => l.toLowerCase()), ...INTEREST.filter((k) => topics.has(k))]),
  ].slice(0, 6);

  const now = Date.now();
  const accountAgeYears = Math.max(0, Math.round((now - new Date(user.created_at).getTime()) / (365.25 * 864e5)));

  // ---- 30-day activity sparkline from the public events feed ----
  const activity = new Array(30).fill(0);
  const days = new Set<string>();
  for (const e of events) {
    const t = new Date(e.created_at).getTime();
    const dayIdx = 29 - Math.floor((now - t) / 864e5);
    if (dayIdx >= 0 && dayIdx < 30) activity[dayIdx] += 1;
    days.add(new Date(e.created_at).toISOString().slice(0, 10));
  }

  // ---- invented, evidence-based metrics ----
  const last14 = activity.slice(16).reduce((a, b) => a + b, 0);
  const prior14 = activity.slice(2, 16).reduce((a, b) => a + b, 0);
  const momentum = prior14 > 0 ? last14 / prior14 : last14 > 0 ? 2 : 1;
  const streak = shipStreak(events);
  const freshFire = owned.filter((r) => now - new Date(r.created_at).getTime() < 90 * 864e5).length;

  const metrics: HackerMetric[] = [
    { key: "momentum", label: "Momentum", emoji: "🔥", value: `${momentum.toFixed(1)}×`, hint: "recent vs baseline shipping" },
    { key: "streak", label: "Ship streak", emoji: "⚡", value: `${streak}d`, hint: "recent active days" },
    { key: "polyglot", label: "Polyglot", emoji: "🌐", value: `${topLanguages.length || 1}`, hint: "languages shipped" },
    { key: "stars", label: "Star gravity", emoji: "⭐", value: kfmt(totalStars), hint: "stars pulled" },
    { key: "fresh", label: "Fresh fire", emoji: "🚀", value: `${freshFire}`, hint: "new repos, 90d" },
    { key: "reach", label: "Reach", emoji: "📡", value: kfmt(user.followers), hint: "followers" },
  ];

  const stats = { publicRepos: user.public_repos, followers: user.followers, totalStars, topLanguages, accountAgeYears };

  const card: HackerCard = {
    handle,
    name: user.name ?? undefined,
    avatarUrl: user.avatar_url,
    bio: user.bio ?? undefined,
    xHandle: xHandle?.trim().replace(/^@/, "") || undefined,
    summary: deterministicSummary(user, stats, tags),
    tags: tags.length ? tags : ["builder"],
    metrics,
    activity,
    stats,
    source: "github",
  };
  return { ok: true, card };
}

function shipStreak(events: GhEvent[]): number {
  const days = [...new Set(events.map((e) => new Date(e.created_at).toISOString().slice(0, 10)))].sort().reverse();
  if (days.length === 0) return 0;
  let streak = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1]).getTime();
    const cur = new Date(days[i]).getTime();
    if (Math.round((prev - cur) / 864e5) === 1) streak++;
    else break;
  }
  return streak;
}

function kfmt(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return `${n}`;
}

export function deterministicSummary(
  user: GhUser,
  stats: HackerCard["stats"],
  tags: string[]
): string {
  const langs = (stats.topLanguages ?? []).slice(0, 2).join(" & ");
  const bits: string[] = [];
  if (langs) bits.push(`Builds in ${langs}`);
  if (stats.publicRepos) bits.push(`${stats.publicRepos} repos`);
  if (stats.totalStars) bits.push(`${stats.totalStars.toLocaleString()}★`);
  if (stats.accountAgeYears) bits.push(`${stats.accountAgeYears}y shipping`);
  const lead = user.bio?.trim() || (tags.length ? `Into ${tags.slice(0, 3).join(", ")}.` : "");
  return [lead, bits.join(" · ")].filter(Boolean).join(" ");
}
