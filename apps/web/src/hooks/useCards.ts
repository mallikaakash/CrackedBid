"use client";

import { useQueries } from "@tanstack/react-query";
import type { HackerCard } from "@/lib/types";

/** Fetch (and cache) the AI hacker card for each handle from /api/card. */
export function useCards(handles: string[]) {
  const results = useQueries({
    queries: handles.map((handle) => ({
      queryKey: ["card", handle],
      staleTime: 5 * 60_000,
      retry: 1,
      queryFn: async (): Promise<HackerCard | null> => {
        const res = await fetch(`/api/card?handle=${encodeURIComponent(handle)}`);
        if (!res.ok) return null;
        const json = await res.json();
        return (json.card as HackerCard) ?? null;
      },
    })),
  });

  const byHandle: Record<string, HackerCard> = {};
  results.forEach((r, i) => {
    if (r.data) byHandle[handles[i]] = r.data;
  });
  return byHandle;
}
