import { Redis } from "@upstash/redis";

/**
 * Shared attention counters — the live numbers CrackedBid renders in the UI:
 *   - a global "visitors since launch" tally
 *   - per-card click counts (how many times each hacker's card was opened)
 *
 * Backed by Upstash Redis in production (set UPSTASH_REDIS_REST_URL +
 * UPSTASH_REDIS_REST_TOKEN). With no env configured it falls back to an
 * in-process map so local dev works — those numbers are per-process and reset
 * on restart, which is fine for `pnpm dev`.
 */

const VISITORS_KEY = "crackedbid:visitors";
const CLICKS_KEY = "crackedbid:clicks"; // hash: handle -> count

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
export const statsLive = Boolean(url && token);

const redis = statsLive ? new Redis({ url: url!, token: token! }) : null;

// -- in-memory fallback (local dev without Upstash) --------------------------
const memVisitors = { n: 0 };
const memClicks = new Map<string, number>();

const norm = (h: string) => h.trim().replace(/^@/, "").toLowerCase();

export async function bumpVisitor(): Promise<number> {
  if (redis) return redis.incr(VISITORS_KEY);
  return (memVisitors.n += 1);
}

export async function getVisitors(): Promise<number> {
  if (redis) return (await redis.get<number>(VISITORS_KEY)) ?? 0;
  return memVisitors.n;
}

export async function bumpClick(handle: string): Promise<number> {
  const h = norm(handle);
  if (!h) return 0;
  if (redis) return redis.hincrby(CLICKS_KEY, h, 1);
  const next = (memClicks.get(h) ?? 0) + 1;
  memClicks.set(h, next);
  return next;
}

/** Click counts for a set of handles, as a { handle: count } map. */
export async function getClicks(handles: string[]): Promise<Record<string, number>> {
  const wanted = handles.map(norm).filter(Boolean);
  if (wanted.length === 0) return {};
  if (redis) {
    const all = (await redis.hgetall<Record<string, number>>(CLICKS_KEY)) ?? {};
    const out: Record<string, number> = {};
    for (const h of wanted) out[h] = Number(all[h] ?? 0);
    return out;
  }
  const out: Record<string, number> = {};
  for (const h of wanted) out[h] = memClicks.get(h) ?? 0;
  return out;
}
