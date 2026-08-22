"use client";

import { motion } from "framer-motion";
import { fmtMon } from "@/lib/format";
import type { HackerRow } from "@/lib/types";
import { BackButton } from "./BackButton";
import { Sparkline } from "./Sparkline";

const PANEL_COLORS = ["bg-panel-yellow", "bg-panel-pink", "bg-panel-lav", "bg-panel-mint"];

export function RankRow({ row, rank }: { row: HackerRow; rank: number }) {
  const color = PANEL_COLORS[(rank - 1) % PANEL_COLORS.length];
  const card = row.card;

  return (
    <motion.article
      layout
      layoutId={row.hackerId}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ layout: { type: "spring", stiffness: 500, damping: 34 }, duration: 0.2 }}
      className={`${color} border-3.5 border-ink rounded-chunk shadow-brutal p-5 grid gap-4 items-center`}
      style={{ gridTemplateColumns: "auto 1fr auto" }}
    >
      <div
        className={`font-display text-4xl w-[74px] h-[74px] flex items-center justify-center border-3.5 border-ink rounded-[16px] shadow-brutal-sm ${
          rank === 1 ? "bg-gold" : "bg-panel-cream"
        }`}
      >
        {rank === 1 ? "👑" : rank}
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <b className="font-display text-xl">@{row.handle}</b>
          {card?.name && <span className="font-mono text-[13px] opacity-75">{card.name}</span>}
          {card?.xHandle && (
            <a
              href={`https://x.com/${card.xHandle}`}
              target="_blank"
              rel="noreferrer"
              className="pill bg-ink text-panel-cream"
            >
              𝕏 @{card.xHandle}
            </a>
          )}
        </div>
        {card?.summary && <p className="text-sm font-semibold my-2 max-w-[54ch]">{card.summary}</p>}

        <div className="flex flex-wrap items-center gap-2">
          {(card?.metrics ?? []).slice(0, 4).map((m) => (
            <span key={m.key} className="pill" title={m.hint}>
              {m.emoji} {m.label} <b>{m.value}</b>
            </span>
          ))}
          {card?.activity && card.activity.length > 0 && (
            <span className="pill bg-white flex items-center gap-2">
              <Sparkline data={card.activity} /> 30d
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end gap-2 text-right">
        <div>
          <b className="font-display text-3xl leading-none block tabular-nums">{fmtMon(row.backing)}</b>
          <span className="font-mono text-[11px] uppercase opacity-70">MON backing</span>
          <div className="font-mono text-[11px] opacity-70">
            {row.backerCount} {row.backerCount === 1 ? "backer" : "backers"}
          </div>
        </div>
        <BackButton row={row} rank={rank} />
      </div>
    </motion.article>
  );
}
