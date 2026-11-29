export function KpiTile({
  label, value, sub, tone = "default", progress,
}: {
  label: string; value: string; sub?: string; tone?: "default" | "good" | "warn" | "bad"; progress?: number;
}) {
  const toneClass =
    tone === "good" ? "text-emerald-400" : tone === "warn" ? "text-amber-400" : tone === "bad" ? "text-rose-400" : "text-slate-100";
  const barClass =
    tone === "good" ? "bg-emerald-500" : tone === "warn" ? "bg-amber-500" : tone === "bad" ? "bg-rose-500" : "bg-indigo-500";
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="text-xs uppercase tracking-wide text-slate-400">{label}</div>
      <div className={`text-2xl font-semibold mt-1 ${toneClass}`}>{value}</div>
      {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
      {progress !== undefined && (
        <div className="mt-2 h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div className={`h-full ${barClass}`} style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }} />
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
