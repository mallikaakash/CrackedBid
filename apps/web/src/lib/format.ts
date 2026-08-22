import { formatEther } from "viem";

/** Format a wei bigint as a short MON string, e.g. 42, 1.5, 0.03. */
export function fmtMon(wei: bigint, maxFrac = 3): string {
  const s = formatEther(wei);
  const n = Number(s);
  if (n === 0) return "0";
  if (n >= 100) return n.toFixed(0);
  // trim trailing zeros
  return parseFloat(n.toFixed(maxFrac)).toString();
}

export function shortAddr(a?: string): string {
  if (!a) return "";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

/** Humanize a duration in seconds, e.g. "2h 14m", "3m 20s". */
export function fmtDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}
