"use client";

import { motion } from "framer-motion";
import { fmtMon } from "@/lib/format";
import type { HackerRow } from "@/lib/types";
import { BackButton } from "./BackButton";
import { Sparkline } from "./Sparkline";

const PANEL_COLORS = ["bg-panel-yellow", "bg-panel-pink", "bg-panel-lav", "bg-panel-mint"];

export function RankRow({
  row,
  rank,
  clicks,
  onOpen,
}: {
  row: HackerRow;
  rank: number;
  clicks?: number;
  onOpen?: (handle: string) => void;
}) {
  const color = PANEL_COLORS[(rank - 1) % PANEL_COLORS.length];
  const card = row.card;
  const githubUrl = `https://github.com/${row.handle}`;
  // GitHub serves an avatar for any handle at /<handle>.png — works even when
  // the card API hasn't resolved yet (or for demo rows with no avatarUrl).
  const avatar = card?.avatarUrl || `https://github.com/${row.handle}.png?size=120`;

  const open = () => {
    onOpen?.(row.handle);
    window.open(githubUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <motion.article
      layout
      layoutId={row.hackerId}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ layout: { type: "spring", stiffness: 500, damping: 34 }, duration: 0.2 }}
      onClick={open}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") open();
      }}
      title={`Open ${row.handle} on GitHub`}
      className={`${color} border-3.5 border-ink rounded-chunk shadow-brutal p-4 sm:p-5 flex flex-col gap-3 sm:grid sm:gap-4 sm:items-center sm:grid-cols-[auto_1fr_auto] cursor-pointer transition-transform hover:-translate-y-0.5`}
    >
      <div
        className={`font-display text-3xl w-14 h-14 sm:text-4xl sm:w-[74px] sm:h-[74px] flex items-center justify-center border-3.5 border-ink rounded-[16px] shadow-brutal-sm shrink-0 ${
          rank === 1 ? "bg-gold" : "bg-panel-cream"
        }`}
      >
        {rank === 1 ? "👑" : rank}
      </div>

      <div className="min-w-0">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatar}
            alt=""
            width={52}
            height={52}
            className="shrink-0 w-11 h-11 sm:w-[52px] sm:h-[52px] border-3.5 border-ink rounded-[14px] bg-panel-cream object-cover"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <b className="font-display text-xl group-hover:underline">@{row.handle}</b>
              <span className="pill bg-white/70 text-[11px]">↗ GitHub</span>
              {card?.name && <span className="font-mono text-[13px] opacity-75">{card.name}</span>}
              {card?.xHandle && (
                <a
                  href={`https://x.com/${card.xHandle}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="pill bg-ink text-panel-cream"
                >
                  𝕏 @{card.xHandle}
                </a>
              )}
            </div>
            {card?.summary && (
              <p className="text-sm font-semibold my-2 max-w-[54ch]">{card.summary}</p>
            )}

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

            <div className="mt-2 font-mono text-[11px] uppercase tracking-wide opacity-70 flex flex-wrap gap-x-3 gap-y-1">
              <span>🖱️ {(clicks ?? 0).toLocaleString()} card clicks</span>
              {row.selfStake > 0n && <span>🎯 {fmtMon(row.selfStake)} self-stake</span>}
              {row.communityBacking > 0n && <span>💜 {fmtMon(row.communityBacking)} community</span>}
            </div>
          </div>
        </div>
      </div>

      <div
        className="flex flex-row items-center justify-between gap-3 w-full border-t-3.5 border-ink/15 pt-3 sm:w-auto sm:border-t-0 sm:pt-0 sm:flex-col sm:items-end sm:gap-2 sm:text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <b className="font-display text-2xl sm:text-3xl leading-none block tabular-nums">{fmtMon(row.backing)}</b>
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
