"use client";

import { useEffect, useState } from "react";
import { formatEther } from "viem";
import { fmtDuration } from "@/lib/format";
import type { BoardState } from "@/lib/types";

const SHARES = [30, 20, 14, 10, 8, 6, 4, 3, 3, 2];

/** Hero: the live prize pool + countdown + who's #1. */
export function PrizePool({ board, championHandle }: { board: BoardState; championHandle?: string }) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const left = Math.max(0, board.seasonEnd - now);
  const pool = Number(formatEther(board.prizePool));
  const finalMinutes = left <= 600 && left > 0;

  return (
    <div className="bg-panel-cream panel p-6 mb-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className={`pill mb-2 ${finalMinutes ? "bg-hot text-white" : "bg-gold"}`}>
            {board.finalized ? "🏁 Season over" : finalMinutes ? "🔥 Final standoff" : "🔴 Live"}
          </div>
          <div className="font-mono text-xs uppercase opacity-70">Prize pool</div>
          <div className="font-display text-5xl sm:text-6xl tabular-nums text-monad leading-none">
            {pool.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
          <div className="font-mono text-xs uppercase">MON · split by the top 10</div>
        </div>

        <div className="text-right">
          <div className="font-mono text-xs uppercase opacity-70">
            {board.finalized ? "Champion" : "Time left"}
          </div>
          {board.finalized ? (
            <div className="font-display text-3xl sm:text-4xl">👑 @{championHandle ?? "?"}</div>
          ) : (
            <div className={`font-display text-4xl sm:text-5xl tabular-nums ${finalMinutes ? "text-hot" : ""}`}>
              {fmtDuration(left)}
            </div>
          )}
          <div className="mt-2 pill">
            {board.finalized ? "prizes claimable" : `#1 wins ${(pool * SHARES[0]) / 100} MON`}
          </div>
        </div>
      </div>
    </div>
  );
}
