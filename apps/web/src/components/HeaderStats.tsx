"use client";

import { formatEther } from "viem";
import type { BoardState } from "@/lib/types";

/**
 * The attention-market header strip: total MON that has flowed through the
 * board, how many hackers are on it, and the live visitor tally.
 */
export function HeaderStats({ board, visitors }: { board: BoardState; visitors?: number }) {
  const totalFunded = board.rows.reduce((sum, r) => sum + r.backing, 0n);
  const funded = Number(formatEther(totalFunded));
  const devCount = board.rows.length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
      <Stat
        className="bg-panel-mint"
        emoji="💰"
        value={`${funded.toLocaleString(undefined, { maximumFractionDigits: funded >= 100 ? 0 : 2 })} MON`}
        label="Total funded"
        hint="MON backed to hackers so far"
      />
      <Stat
        className="bg-panel-lav"
        emoji="🧑‍💻"
        value={devCount.toLocaleString()}
        label="Cracked devs"
        hint="hackers on the leaderboard"
      />
      <Stat
        className="bg-panel-yellow"
        emoji="👀"
        value={visitors != null ? visitors.toLocaleString() : "—"}
        label="Visitors since launch"
        hint="total sessions"
      />
    </div>
  );
}

function Stat({
  className,
  emoji,
  value,
  label,
  hint,
}: {
  className: string;
  emoji: string;
  value: string;
  label: string;
  hint: string;
}) {
  return (
    <div
      className={`${className} border-3.5 border-ink rounded-chunk shadow-brutal-sm px-4 py-3`}
      title={hint}
    >
      <div className="font-display text-2xl sm:text-3xl tabular-nums leading-none">
        {emoji} {value}
      </div>
      <div className="font-mono text-[11px] uppercase tracking-wide opacity-70 mt-1">{label}</div>
    </div>
  );
}
