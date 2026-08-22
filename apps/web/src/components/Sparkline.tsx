/** Tiny inline-SVG activity sparkline (no deps). */
export function Sparkline({ data, className = "" }: { data: number[]; className?: string }) {
  if (!data || data.length === 0) return null;
  const w = 120;
  const h = 28;
  const max = Math.max(1, ...data);
  const step = w / (data.length - 1 || 1);
  const pts = data.map((v, i) => `${(i * step).toFixed(1)},${(h - (v / max) * h).toFixed(1)}`).join(" ");
  const last = data[data.length - 1];

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      className={className}
      preserveAspectRatio="none"
      aria-hidden
    >
      <polyline points={pts} fill="none" stroke="#0B0A0F" strokeWidth="2.5" strokeLinejoin="round" />
      <circle
        cx={(w).toFixed(1)}
        cy={(h - (last / max) * h).toFixed(1)}
        r="3"
        fill="#836EF9"
        stroke="#0B0A0F"
        strokeWidth="1.5"
      />
    </svg>
  );
}
