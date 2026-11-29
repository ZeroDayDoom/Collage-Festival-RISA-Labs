export function KpiTile({
  label, value, sub, tone = "default", progress, stamp,
}: {
  label: string; value: string; sub?: string; tone?: "default" | "good" | "warn" | "bad"; progress?: number;
  stamp?: string;
}) {
  const toneColor =
    tone === "good" ? "#4ade80" : tone === "warn" ? "#fbbf24" : tone === "bad" ? "#fb7185" : "#a78bfa";
  return (
    <div className="pass panel p-4 pr-8">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] font-bold tracking-[0.18em] uppercase text-[var(--ink-dim)]">{label}</div>
        {stamp && (
          <span className="text-[9px] font-bold tracking-[0.14em] uppercase px-1.5 py-0.5 rounded border"
            style={{ color: toneColor, borderColor: `${toneColor}55`, background: `${toneColor}14` }}>
            {stamp}
          </span>
        )}
      </div>
      <div className="font-display text-[30px] mt-1.5" style={{ color: toneColor }}>{value}</div>
      {sub && <div className="text-[11px] text-[var(--ink-dim)] mt-1 leading-snug">{sub}</div>}
      {progress !== undefined && (
        <div className="mt-2.5 h-1.5 rounded-full bg-[rgba(168,130,255,0.12)] overflow-hidden">
          <div className="h-full rounded-full"
            style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%`, background: `linear-gradient(90deg, #7c3aed, ${toneColor})` }} />
        </div>
      )}
    </div>
  );
}

export function inr(n: number): string {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

export function pct(x: number): string {
  return (x * 100).toFixed(1) + "%";
}
