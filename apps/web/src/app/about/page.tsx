"use client";

import Link from "next/link";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { useStats } from "@/hooks/useStats";
import { BgWord, Frame } from "@/components/Chrome";
import { TopBar } from "@/components/TopBar";
import { HeaderStats } from "@/components/HeaderStats";

const AUDIENCE = [
  {
    emoji: "🧠",
    title: "Devs with conviction",
    body: "Bet on your own technical chops. Self-stake signals belief; the community backing you pays you real MON, straight to your wallet.",
  },
  {
    emoji: "💜",
    title: "The community",
    body: "Reward the builders who are genuinely cooking — not the loudest. Think Patreon × Outbid.lol, but the money goes to the dev, not a platform.",
  },
  {
    emoji: "🔭",
    title: "Talent scouts & companies",
    body: "A live, money-weighted signal of who's shipping. The leaderboard is a hiring funnel that the crowd curates for you.",
  },
  {
    emoji: "🏆",
    title: "Hackathons & organizers",
    body: "Put up a community prize pool. The top 10 cracked devs split it trustlessly on-chain at season end — transparent, no committee, no spreadsheet.",
  },
];

export default function AboutPage() {
  const { data: board } = useLeaderboard();
  const handles = board?.rows.map((r) => r.handle) ?? [];
  const { stats } = useStats(handles);

  return (
    <>
      <BgWord />
      <Frame>
        <TopBar />

        <div className="bg-panel-cream panel p-6 sm:p-8">
          <div className="inline-block bg-ink text-panel-yellow font-display text-[13px] uppercase tracking-wide px-3.5 py-1.5 rounded-[10px] -rotate-1 mb-4">
            About
          </div>
          <h1 className="font-display text-4xl sm:text-5xl uppercase leading-[0.95]">
            A live on-chain attention market for <span className="text-monad">cracked hackers</span>
          </h1>
          <p className="font-semibold text-lg mt-4 max-w-[62ch]">
            Claim a GitHub-derived hacker card. Back who you rate with MON — it goes straight to
            them. Bet on yourself. The leaderboard ranks by total backing, and at season end an
            organizer prize pool is split among the top 10. Put your money where your mouth is.
          </p>
        </div>

        {board && (
          <div className="mt-4">
            <HeaderStats board={board} visitors={stats?.visitors} />
          </div>
        )}

        <div className="mt-4">
          <div className="inline-block bg-ink text-panel-yellow font-display text-[13px] uppercase tracking-wide px-3.5 py-1.5 rounded-[10px] -rotate-1 mb-3">
            Who uses it & why
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {AUDIENCE.map((a) => (
              <div key={a.title} className="bg-panel-mint panel p-5">
                <div className="font-display text-xl uppercase">
                  {a.emoji} {a.title}
                </div>
                <p className="font-semibold text-sm mt-2">{a.body}</p>
              </div>
            ))}
          </div>
        </div>

        <FounderCard />

        <section className="mt-5 bg-panel-yellow panel p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl uppercase leading-none">Think you&apos;re cracked?</h2>
            <p className="font-semibold mt-2 max-w-[44ch] text-sm">
              Claim your card, self-stake your conviction, and let the crowd back you up.
            </p>
          </div>
          <Link href="/claim" className="btn-brutal bg-ink text-panel-yellow text-base px-6 py-4">
            Claim your card →
          </Link>
        </section>
      </Frame>
    </>
  );
}

function FounderCard() {
  return (
    <div className="mt-4">
      <div className="inline-block bg-ink text-panel-yellow font-display text-[13px] uppercase tracking-wide px-3.5 py-1.5 rounded-[10px] -rotate-1 mb-3">
        Built by
      </div>
      <div className="bg-panel-lav panel p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://github.com/mallikaakash.png?size=200"
          alt="Aakash Mallik"
          width={120}
          height={120}
          className="shrink-0 border-3.5 border-ink rounded-chunk shadow-brutal-sm bg-panel-cream object-cover"
        />
        <div className="min-w-0 text-center sm:text-left">
          <div className="font-display text-3xl uppercase">Aakash Mallik</div>
          <p className="font-semibold text-sm mt-2 max-w-[52ch]">
            Builder shipping CrackedBid for Monad Blitz — turning GitHub cred into a live,
            money-weighted market for who&apos;s actually cooking.
          </p>
          <div className="flex flex-wrap gap-2 mt-4 justify-center sm:justify-start">
            <a
              href="https://github.com/mallikaakash"
              target="_blank"
              rel="noreferrer"
              className="btn-brutal bg-ink text-panel-cream text-sm"
            >
              ↗ GitHub · @mallikaakash
            </a>
            <a
              href="https://x.com/malliktwts"
              target="_blank"
              rel="noreferrer"
              className="btn-brutal bg-white text-ink text-sm"
            >
              𝕏 @malliktwts
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
