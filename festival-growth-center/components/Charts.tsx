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
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <h3 className="text-sm font-medium text-slate-300 mb-3">
        Registrations &amp; spend per day (Jan 15 → Apr 20)
      </h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gReg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818cf8" stopOpacity={0.5} />
                <stop offset="100%" stopColor="#818cf8" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="gSpend" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#34d399" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
            <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 10 }} tickFormatter={(d: string) => d.slice(5)} />
            <YAxis tick={{ fill: "#64748b", fontSize: 10 }} />
            <Tooltip
              contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0", fontSize: 12 }}
              formatter={(value: any, name: any) =>
                name === "spend" ? ["₹" + Number(value).toLocaleString("en-IN"), "Spend"] : [value, name === "registrations" ? "Registrations" : name]
              }
            />
            <Area type="monotone" dataKey="spend" stroke="#34d399" fill="url(#gSpend)" strokeWidth={1.5} yAxisId="left" />
            <Area type="monotone" dataKey="registrations" stroke="#818cf8" fill="url(#gReg)" strokeWidth={1.5} yAxisId="right" />
            <YAxis yAxisId="left" orientation="left" hide />
            <YAxis yAxisId="right" orientation="right" hide />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function FunnelBars({
  stages,
}: {
  stages: { label: string; value: number; note?: string; anonymous?: boolean; pctOfPrev?: number }[];
}) {
  const max = Math.max(...stages.map((s) => s.value), 1);
  return (
    <div className="space-y-2">
      {stages.map((s) => (
        <div key={s.label} className="flex items-center gap-3">
          <div className="w-44 text-xs text-slate-400 shrink-0">
            {s.label}
            {s.anonymous && <span className="text-slate-600"> (anon)</span>}
          </div>
          <div className="flex-1 h-6 rounded-md bg-slate-800/60 overflow-hidden relative">
            <div
              className={`h-full rounded-md ${s.anonymous ? "bg-slate-600" : "bg-indigo-500/80"}`}
              style={{ width: `${(s.value / max) * 100}%` }}
            />
            <div className="absolute inset-y-0 left-3 flex items-center text-xs font-medium text-white drop-shadow">
              {s.value.toLocaleString("en-IN")}
            </div>
          </div>
          <div className="w-40 text-[11px] text-slate-500 shrink-0 text-right">
            {s.pctOfPrev !== undefined && <span className="text-indigo-300">{s.pctOfPrev}%</span>} {s.note ?? ""}
          </div>
        </div>
      ))}
    </div>
  );
}
