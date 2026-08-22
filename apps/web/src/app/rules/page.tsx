import Link from "next/link";
import { BgWord, Frame } from "@/components/Chrome";
import { TopBar } from "@/components/TopBar";

const SPLIT = [30, 20, 14, 10, 8, 6, 4, 3, 3, 2];

export default function RulesPage() {
  return (
    <>
      <BgWord />
      <Frame>
        <TopBar />

        <div className="bg-panel-cream panel p-6 sm:p-8">
          <div className="inline-block bg-ink text-panel-yellow font-display text-[13px] uppercase tracking-wide px-3.5 py-1.5 rounded-[10px] -rotate-1 mb-4">
            Rules
          </div>
          <h1 className="font-display text-4xl sm:text-5xl uppercase leading-[0.95]">
            Rank is the <span className="text-monad">backing</span> — nothing else
          </h1>
          <p className="font-semibold text-lg mt-4 max-w-[62ch]">
            CrackedBid is a public leaderboard for hackers. No ads, no algorithm, no committee.
            You climb by getting backed with MON. It&apos;s all on-chain on Monad testnet — every
            number here is verifiable.
          </p>
        </div>

        <Section title="How ranking works" color="bg-panel-mint">
          <Rule>
            Your rank is your <b>total backing</b> in MON (self-stake + community). Highest total
            sits at <b>#1</b>. Backing only ever goes up.
          </Rule>
          <Rule>
            There are <b>two kinds of backing</b>, auto-detected by who&apos;s paying:
          </Rule>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
            <div className="bg-white border-3.5 border-ink rounded-chunk p-4">
              <div className="font-display text-lg uppercase">💜 Community backing</div>
              <p className="font-semibold text-sm mt-1">
                Anyone backs a hacker → the MON is forwarded <b>straight to that dev&apos;s wallet</b>.
                Pure patronage. It ranks them.
              </p>
            </div>
            <div className="bg-white border-3.5 border-ink rounded-chunk p-4">
              <div className="font-display text-lg uppercase">🎯 Self-stake</div>
              <p className="font-semibold text-sm mt-1">
                Back your own card → the MON goes to the organizer wallet, <b>non-refundable</b>.
                It&apos;s costly conviction — it can&apos;t be farmed for free because the money
                actually leaves you.
              </p>
            </div>
          </div>
          <Rule>
            <b>No refunds.</b> Backing is a tip, not an escrow — community MON reaches the dev, self-stake
            reaches the pool-owner. You&apos;re putting your money where your mouth is.
          </Rule>
        </Section>

        <Section title="What you can claim" color="bg-panel-yellow">
          <Rule>
            A <b>GitHub handle</b>. We read your public activity and build a cracked-hacker card —
            momentum, ship streak, polyglot, star gravity, and more — with an optional 𝕏 handle.
          </Rule>
          <Rule>
            One profile per handle. It&apos;s keyed on-chain by the handle itself, so a card is
            reconstructable purely from chain data.
          </Rule>
          <Rule>
            Cards are clickable — they open the dev&apos;s GitHub — and every card tracks how many
            times it&apos;s been opened.
          </Rule>
        </Section>

        <Section title="The prize pool & payout" color="bg-panel-pink">
          <Rule>
            Sponsors and organizers <b>fund a prize pool</b>. At season end, the <b>top 10 by
            backing</b> split it on a fixed, strictly-decreasing schedule:
          </Rule>
          <div className="overflow-x-auto mt-1">
            <div className="flex gap-1.5 min-w-max">
              {SPLIT.map((pct, i) => (
                <div
                  key={i}
                  className={`border-3.5 border-ink rounded-[12px] px-3 py-2 text-center ${
                    i === 0 ? "bg-gold" : "bg-white"
                  }`}
                >
                  <div className="font-display text-lg tabular-nums">{pct}%</div>
                  <div className="font-mono text-[10px] uppercase opacity-70">#{i + 1}</div>
                </div>
              ))}
            </div>
          </div>
          <Rule>
            <b>#1 mints a soulbound &ldquo;Hacker of the Blitz&rdquo; badge</b> — non-transferable,
            yours forever.
          </Rule>
          <Rule>
            Winners are picked <b>trustlessly on-chain</b> by scanning the board — no ordering is
            submitted or trusted. Payouts are pull-based: winners withdraw their share.
          </Rule>
        </Section>

        <Section title="The season" color="bg-panel-lav">
          <Rule>
            A season runs for a <b>fixed duration</b> set at deploy. When it ends, backing closes and
            the pool settles.
          </Rule>
          <Rule>
            The organizer can <b>finalize early</b> for an on-stage finale. Once finalized, the board
            is locked — no more backing, and it can&apos;t be finalized twice.
          </Rule>
        </Section>

        <section className="mt-5 bg-panel-mint panel p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl uppercase leading-none">Ready to climb?</h2>
            <p className="font-semibold mt-2 max-w-[44ch] text-sm">
              Claim your card and stake your conviction — or back the dev you rate.
            </p>
          </div>
          <Link href="/" className="btn-brutal bg-ink text-panel-yellow text-base px-6 py-4">
            See the board →
          </Link>
        </section>
      </Frame>
    </>
  );
}

function Section({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <div className="inline-block bg-ink text-panel-yellow font-display text-[13px] uppercase tracking-wide px-3.5 py-1.5 rounded-[10px] -rotate-1 mb-3">
        {title}
      </div>
      <div className={`${color} panel p-6 flex flex-col gap-3`}>{children}</div>
    </div>
  );
}

function Rule({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 items-start">
      <span className="font-display text-monad text-xl leading-none mt-0.5">›</span>
      <p className="font-semibold text-[15px]">{children}</p>
    </div>
  );
}
