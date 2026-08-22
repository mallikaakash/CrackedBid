"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export type Stats = { visitors: number; clicks: Record<string, number>; live: boolean };

const norm = (h: string) => h.trim().replace(/^@/, "").toLowerCase();

async function fetchStats(handles: string[]): Promise<Stats> {
  const qs = handles.length ? `?handles=${encodeURIComponent(handles.join(","))}` : "";
  const res = await fetch(`/api/track${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("stats fetch failed");
  return res.json();
}

/**
 * Live attention counters for the board: a global visitor tally + per-card
 * click counts. Records one visit per browser session, then polls.
 */
export function useStats(handles: string[]) {
  const qc = useQueryClient();
  const key = handles.map(norm).sort().join(",");

  // Count this visitor once per tab session (refreshes don't re-count).
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("cb:visited")) return;
    sessionStorage.setItem("cb:visited", "1");
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "visit" }),
    })
      .then(() => qc.invalidateQueries({ queryKey: ["stats"] }))
      .catch(() => {});
  }, [qc]);

  const query = useQuery<Stats>({
    queryKey: ["stats", key],
    queryFn: () => fetchStats(handles),
    refetchInterval: 8000,
    enabled: handles.length > 0,
  });

  /** Register a card click (fire-and-forget) and optimistically bump the count. */
  function trackClick(handle: string) {
    const h = norm(handle);
    qc.setQueryData<Stats>(["stats", key], (prev) =>
      prev ? { ...prev, clicks: { ...prev.clicks, [h]: (prev.clicks[h] ?? 0) + 1 } } : prev
    );
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "click", handle: h }),
    }).catch(() => {});
  }

  return { stats: query.data, trackClick };
}
