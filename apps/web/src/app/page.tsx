"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { useCards } from "@/hooks/useCards";
import { useStats } from "@/hooks/useStats";
import { BgWord, Frame, Marquee } from "@/components/Chrome";
import { TopBar } from "@/components/TopBar";
import { PrizePool } from "@/components/PrizePool";
import { HeaderStats } from "@/components/HeaderStats";
import { FinalizeBar } from "@/components/FinalizeBar";
import { RankRow } from "@/components/RankRow";

export default function Home() {
  const { data: board, isLoading } = useLeaderboard();
  const handles = board?.rows.map((r) => r.handle) ?? [];
  const cards = useCards(handles);
  const { stats, trackClick } = useStats(handles);
  const rows = (board?.rows ?? []).map((r) => ({ ...r, card: r.card ?? cards[r.handle] }));

  const champHandle = rows[0]?.handle;
  const overtake = useOvertakeToast(rows.map((r) => r.handle));

  const ticker = board
    ? [
        ...rows.slice(0, 3).map((r) => `👑 @${r.handle} · ${fmtShort(r.backing)} MON`),
        "🔥 back who's cooking — money goes straight to them",
        "💸 no refunds. pure conviction.",
        "⚡ live on monad",
      ]
    : ["loading the leaderboard…"];

  return (
    <>
      <BgWord />
      <Frame>
        <TopBar />
        <Marquee items={ticker} />

        {board && <PrizePool board={board} championHandle={champHandle} />}
        {board && <HeaderStats board={board} visitors={stats?.visitors} />}
        {board && <FinalizeBar board={board} />}

        <div className="inline-block bg-ink text-panel-yellow font-display text-[13px] uppercase tracking-wide px-3.5 py-1.5 rounded-[10px] my-3 -rotate-1">
          Who is cooking?
        </div>
        {board?.demo && <p className="mb-3 pill bg-panel-pink">demo data — deploy to go live on Monad</p>}

        <motion.div layout className="flex flex-col gap-4">
          {isLoading && <p className="font-display text-xl">Loading…</p>}
          <AnimatePresence>
            {rows.map((row, i) => (
              <RankRow
                key={row.hackerId}
                row={row}
                rank={i + 1}
                clicks={stats?.clicks?.[row.handle.toLowerCase()]}
                onOpen={trackClick}
              />
            ))}
          </AnimatePresence>
          {board && rows.length === 0 && (
            <div className="bg-panel-mint panel p-6">
              <h2 className="font-display text-2xl uppercase">No hackers yet</h2>
              <p className="font-semibold mt-2">
                Be first — <Link href="/claim" className="underline">claim your card</Link> and stake your
                conviction.
              </p>
            </div>
          )}
        </motion.div>

        <ClaimCta />

        <p className="mt-6 text-center font-mono text-[12px] uppercase tracking-wide opacity-80">
          Back who&apos;s cooking · money goes straight to them · top 10 split the pool · chain 10143
        </p>
      </Frame>

      <AnimatePresence>
        {overtake && (
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-hot text-white font-display uppercase text-lg px-6 py-3 border-3.5 border-ink rounded-chunk shadow-brutal"
          >
            🔥 @{overtake.up} overtakes @{overtake.down}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Detects when the ordering of handles changes and surfaces a toast. */
function useOvertakeToast(order: string[]) {
  const prev = useRef<string[]>([]);
  const [toast, setToast] = useState<{ up: string; down: string } | null>(null);

  useEffect(() => {
    const before = prev.current;
    if (before.length && order.length) {
      for (let i = 0; i < order.length; i++) {
        const h = order[i];
        const was = before.indexOf(h);
        if (was > i && before[i]) {
          setToast({ up: h, down: before[i] });
          const t = setTimeout(() => setToast(null), 3500);
          prev.current = order;
          return () => clearTimeout(t);
        }
      }
    }
    prev.current = order;
  }, [order.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  return toast;
}

function ClaimCta() {
  return (
    <section className="mt-5 bg-panel-mint panel p-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl uppercase leading-none">Claim your hacker card</h2>
        <p className="font-semibold mt-2 max-w-[40ch] text-sm">
          Connect wallet + GitHub. We read your public activity and build your card. ~30 seconds.
        </p>
      </div>
      <Link href="/claim" className="btn-brutal bg-ink text-panel-yellow text-base px-6 py-4">
        Claim yours →
      </Link>
    </section>
  );
}

function fmtShort(wei: bigint): string {
  const n = Number(wei) / 1e18;
  return n >= 100 ? n.toFixed(0) : parseFloat(n.toFixed(2)).toString();
}
