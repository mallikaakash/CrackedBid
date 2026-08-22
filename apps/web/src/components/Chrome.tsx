import { ReactNode } from "react";

/** Fixed oversized rotated wordmark behind everything (tone-on-tone). */
export function BgWord({ word = "CRACKEDBID" }: { word?: string }) {
  return (
    <div className="fixed inset-0 z-0 flex flex-col justify-center overflow-hidden pointer-events-none" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="font-display whitespace-nowrap text-center leading-[0.86] opacity-90"
          style={{ fontSize: "22vw", color: "#4e8636", transform: "rotate(-6deg) translateX(-4%)" }}
        >
          {word}
        </span>
      ))}
    </div>
  );
}

/** The salmon frame that wraps the whole app. */
export function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 pb-20 pt-5">
      <div className="bg-frame border-3.5 border-ink rounded-chunk-lg shadow-brutal p-3.5">{children}</div>
    </div>
  );
}

/** Scrolling ticker banner. Items are repeated for a seamless loop. */
export function Marquee({ items }: { items: string[] }) {
  const doubled = [...items, ...items];
  return (
    <div className="bg-panel-lav border-3.5 border-ink rounded-[16px] shadow-brutal-sm overflow-hidden mb-3.5">
      <div className="inline-block whitespace-nowrap py-2 font-display text-[15px] uppercase tracking-wide animate-scroll">
        {doubled.map((t, i) => (
          <span key={i} className="px-7">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
