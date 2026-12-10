/** Small SVG charts for the listening report. No chart library: the shapes are simple and print-like. */

const PALETTE = ["--riso-red", "--riso-blue", "--riso-yellow", "--riso-green", "--riso-pink", "--ink-muted"];
export const sliceColor = (i: number) => `rgb(var(${PALETTE[i % PALETTE.length]}))`;

/**
 * Radar of the DNA scores (0–100). A score we couldn't work out is drawn at the centre and labelled "—",
 * never guessed. The shape grows out from the middle when it appears.
 */
export function Radar({ axes, size = 260 }: { axes: { label: string; value: number | null }[]; size?: number }) {
  const c = size / 2;
  const R = size / 2 - 38;
  const n = axes.length;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [c + Math.cos(a) * R * (v / 100), c + Math.sin(a) * R * (v / 100)] as const;
  };
  const poly = axes.map((ax, i) => pt(i, ax.value ?? 0).join(",")).join(" ");
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-w-[300px] overflow-visible"
      role="img"
      aria-label={axes.map((a) => `${a.label}: ${a.value ?? "not enough data"}`).join(", ")}
    >
      {[25, 50, 75, 100].map((ring) => (
        <polygon
          key={ring}
          points={axes.map((_, i) => pt(i, ring).join(",")).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeOpacity={ring === 100 ? 0.25 : 0.1}
          strokeDasharray={ring === 100 ? undefined : "2 4"}
        />
      ))}
      {axes.map((_, i) => {
        const [x, y] = pt(i, 100);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="currentColor" strokeOpacity="0.1" />;
      })}
      <g className="animate-zoom-in" style={{ transformOrigin: `${c}px ${c}px`, animationDelay: "150ms" }}>
        <polygon points={poly} fill="rgb(var(--riso-red) / 0.18)" stroke="rgb(var(--riso-red))" strokeWidth="2" strokeLinejoin="round" />
        {axes.map((ax, i) => {
          const [x, y] = pt(i, ax.value ?? 0);
          return <circle key={i} cx={x} cy={y} r="3.5" fill="rgb(var(--riso-red))" />;
        })}
      </g>
      {axes.map((ax, i) => {
        const [x, y] = pt(i, 128);
        return (
          <g key={ax.label}>
            <text x={x} y={y - 6} textAnchor="middle" className="fill-current font-mono text-[9px] font-semibold uppercase tracking-[0.16em]" opacity="0.7">
              {ax.label}
            </text>
            <text x={x} y={y + 10} textAnchor="middle" className="fill-current font-display text-[17px]">
              {ax.value ?? "—"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Donut of shares (0–1). Each arc draws itself in turn. */
export function Donut({ slices, size = 180, label }: { slices: { label: string; share: number }[]; size?: number; label: React.ReactNode }) {
  const sw = size * 0.16;
  const r = size / 2 - sw / 2;
  const C = 2 * Math.PI * r;
  const total = slices.reduce((s, x) => s + x.share, 0) || 1;
  let acc = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label={slices.map((s) => `${s.label} ${Math.round(s.share * 100)}%`).join(", ")}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth={sw} />
        {slices.map((s, i) => {
          const len = (s.share / total) * C;
          const gap = slices.length > 1 ? Math.min(2, len / 3) : 0;
          const start = acc;
          acc += len;
          return (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={sliceColor(i)}
              strokeWidth={sw}
              strokeDasharray={`${Math.max(len - gap, 0.1)} ${C}`}
              strokeDashoffset={-start}
              className="animate-fade-in"
              style={{ animationDelay: `${120 + i * 110}ms` }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{label}</div>
    </div>
  );
}
