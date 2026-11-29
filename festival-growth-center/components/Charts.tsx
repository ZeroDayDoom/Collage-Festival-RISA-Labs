"use client";

import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";

export interface TrendPoint {
  date: string;
  spend: number;
  sessions: number;
  registrations: number;
  cumulative_regs: number;
}

export function TrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="panel p-4">
      <div className="sparkle-divider mb-3">The momentum · daily volume</div>

      <div className="text-[10px] font-bold tracking-[0.16em] uppercase text-fuchsia-300 mb-1">Registrations per day</div>
      <div className="h-32 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gReg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e14eca" stopOpacity={0.5} />
                <stop offset="100%" stopColor="#e14eca" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(168,130,255,0.10)" strokeDasharray="3 5" />
            <XAxis dataKey="date" hide />
            <YAxis hide domain={[0, "dataMax + 15"]} />
            <Tooltip
              contentStyle={{ background: "#12081f", border: "1px solid rgba(168,130,255,0.35)", borderRadius: 12, color: "#f3eefe", fontSize: 12 }}
              labelStyle={{ color: "#a99cc9" }}
              formatter={(value: any) => [value, "Registrations"]}
            />
            <Area type="monotone" dataKey="registrations" stroke="#e14eca" fill="url(#gReg)" strokeWidth={2} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="text-[10px] font-bold tracking-[0.16em] uppercase text-amber-300 mb-1">Spend per day (₹)</div>
      <div className="h-32">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gSpend" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(168,130,255,0.10)" strokeDasharray="3 5" />
            <XAxis dataKey="date" tick={{ fill: "#a99cc9", fontSize: 10 }} tickFormatter={(d: string) => d.slice(5)} stroke="rgba(168,130,255,0.2)" />
            <YAxis hide domain={[0, "dataMax + 1000"]} />
            <Tooltip
              contentStyle={{ background: "#12081f", border: "1px solid rgba(168,130,255,0.35)", borderRadius: 12, color: "#f3eefe", fontSize: 12 }}
              labelStyle={{ color: "#a99cc9" }}
              formatter={(value: any) => ["₹" + Number(value).toLocaleString("en-IN"), "Spend"]}
            />
            <Area type="monotone" dataKey="spend" stroke="#fbbf24" fill="url(#gSpend)" strokeWidth={1.6} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** The journey: anonymous crowd noise → verified people on the festival ground. */
export function FunnelBars({
  stages,
}: {
  stages: { label: string; value: number; note?: string; anonymous?: boolean; pctOfPrev?: number }[];
}) {
  const max = Math.max(...stages.map((s) => s.value), 1);
  const stageHue = (i: number, n: number) => {
    const t = i / Math.max(1, n - 1);
    // violet → magenta → amber as we descend the funnel toward the stage
    const stops = ["#7c3aed", "#a855f7", "#d946ef", "#ec4899", "#f472b6", "#f59e0b", "#fbbf24"];
    return stops[Math.min(stops.length - 1, Math.floor(t * (stops.length - 1)))];
  };
  const named = stages.filter((s) => !s.anonymous).length;

  return (
    <div className="space-y-2">
      {stages.map((s, i) => {
        const w = (s.value / max) * 100;
        const color = s.anonymous ? "#4c3a70" : stageHue(i, stages.length);
        return (
          <div key={s.label} className="flex items-center gap-3">
            <div className="w-44 text-[10px] font-bold tracking-[0.12em] uppercase text-[var(--ink-dim)] shrink-0 text-right">
              {s.label}
              {s.anonymous && <div className="text-[8.5px] text-[rgba(169,156,201,0.5)] normal-case tracking-normal">anonymous noise</div>}
            </div>
            <div className="flex-1 h-7 rounded-lg bg-[rgba(168,130,255,0.07)] overflow-hidden relative border border-[rgba(168,130,255,0.08)]">
              <div
                className="h-full rounded-lg"
                style={{ width: `${Math.max(1.5, w)}%`, background: `linear-gradient(90deg, ${color}cc, ${color}66)`, boxShadow: s.anonymous ? "none" : `0 0 18px -4px ${color}` }}
              />
              <div className="absolute inset-y-0 left-3 flex items-center text-[12px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                {s.value.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="w-44 text-[10px] text-[var(--ink-dim)] shrink-0 text-left leading-tight">
              {s.pctOfPrev !== undefined && <span className="font-bold" style={{ color: s.anonymous ? "#a99cc9" : "#fbbf24" }}>{s.pctOfPrev}%</span>} {s.note ?? ""}
            </div>
          </div>
        );
      })}
    </div>
  );
}
