import type { HackerCard } from "@/lib/types";
import { Sparkline } from "./Sparkline";

export function HackerCardPreview({ card }: { card: HackerCard }) {
  return (
    <div className="bg-panel-cream panel p-5">
      <div className="flex items-center gap-3">
        {card.avatarUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.avatarUrl} alt="" width={56} height={56} className="border-3.5 border-ink rounded-[14px]" />
        )}
        <div className="min-w-0">
          <div className="font-display text-2xl">@{card.handle}</div>
          <div className="flex items-center gap-2 flex-wrap">
            {card.name && <span className="font-mono text-xs opacity-70">{card.name}</span>}
            {card.xHandle && (
              <a href={`https://x.com/${card.xHandle}`} target="_blank" rel="noreferrer" className="pill bg-ink text-panel-cream">
                𝕏 @{card.xHandle}
              </a>
            )}
          </div>
        </div>
        {card.source === "github+ai" && <span className="pill bg-monad text-white ml-auto">AI card</span>}
      </div>

      <p className="text-sm font-semibold mt-3">{card.summary}</p>

      <div className="flex flex-wrap gap-2 mt-3">
        {card.tags.map((t) => (
          <span key={t} className="pill">{t}</span>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4">
        {card.metrics.map((m) => (
          <div key={m.key} className="bg-white border-[2.5px] border-ink rounded-[12px] px-3 py-2" title={m.hint}>
            <div className="font-display text-xl tabular-nums">
              {m.emoji} {m.value}
            </div>
            <div className="font-mono text-[10px] uppercase opacity-70">{m.label}</div>
          </div>
        ))}
      </div>

      {card.activity && card.activity.length > 0 && (
        <div className="mt-4 flex items-center gap-3">
          <Sparkline data={card.activity} />
          <span className="font-mono text-[11px] uppercase opacity-70">30-day shipping</span>
        </div>
      )}
    </div>
  );
}
