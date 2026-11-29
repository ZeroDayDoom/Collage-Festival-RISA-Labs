import Link from "next/link";
import { KpiTile, inr, pct } from "@/components/Kpi";
import { FunnelBars, TrendChart } from "@/components/Charts";
import {
  getFunnelSummary, getCampaignPerformance, getDailyTrend,
  getBudgetPacing, projectAttendees, targetInEffect,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const f = getFunnelSummary();
  const camps = getCampaignPerformance();
  const trend = getDailyTrend();
  const pacing = getBudgetPacing();
  const proj = projectAttendees();
  const target = targetInEffect();

  const attVsTarget = f.attended / target.unique_external_visitors_goal;
  const regVsTarget = f.registrations / target.registration_goal;

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-semibold">Growth Dashboard</h1>
          <p className="text-sm text-slate-400">
            CampusFest 2025 actuals vs official targets · live projection for 2026 plan
          </p>
        </div>
        <div className="text-xs text-slate-500">
          Target in effect: <span className="text-slate-300">{target.target_version}</span> (from {new Date(target.effective_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })})
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile label="Attended (verified)" value={f.attended.toLocaleString("en-IN")}
          sub={`${pct(attVsTarget)} of ${target.unique_external_visitors_goal.toLocaleString("en-IN")} target`}
          tone={attVsTarget >= 1 ? "good" : "warn"} progress={attVsTarget} />
        <KpiTile label="Registrations" value={f.registrations.toLocaleString("en-IN")}
          sub={`${pct(regVsTarget)} of ${target.registration_goal.toLocaleString("en-IN")} target`}
          tone={regVsTarget >= 1 ? "good" : "bad"} progress={regVsTarget} />
        <KpiTile label="Confirmed" value={f.confirmed.toLocaleString("en-IN")}
          sub={`${pct(f.confirm_rate)} of registrations`} />
        <KpiTile label="Show-up rate" value={pct(f.showup_rate)}
          sub="attended / registrations"
          tone={f.showup_rate >= 0.75 ? "good" : "warn"} />
        <KpiTile label="Spend" value={inr(f.spend)}
          sub={`CAC ${inr(f.cac)} · ${inr(f.cost_per_attendee)}/attendee`} />
        <KpiTile label="Budget pacing" value={pct(pacing.pacing_pct)}
          sub={`${inr(pacing.spend_to_date)} of ${inr(pacing.total_budget)}`}
          tone={pacing.pacing_pct > 1 ? "bad" : "default"} progress={pacing.pacing_pct} />
      </div>

      {/* Projection */}
      <div className="grid md:grid-cols-3 gap-3">
        <div className="rounded-xl border border-indigo-900/60 bg-indigo-950/30 p-4">
          <div className="text-xs uppercase tracking-wide text-indigo-300">Projected attendees · Base plan</div>
          <div className="text-3xl font-semibold text-indigo-200 mt-1">{proj.base.toLocaleString("en-IN")}</div>
          <div className="text-xs text-slate-400 mt-1">
            vs 2,050 verified external attendees in 2025 · {(proj.base / 2050 - 1 >= 0 ? "+" : "")}{pct(proj.base / 2050 - 1)} · official target 2,200
          </div>
        </div>
        <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/30 p-4">
          <div className="text-xs uppercase tracking-wide text-emerald-300">Projected · Stretch (5 bets firing)</div>
          <div className="text-3xl font-semibold text-emerald-200 mt-1">{proj.stretch.toLocaleString("en-IN")}</div>
          <div className="text-xs text-slate-400 mt-1">
            {(proj.stretch / 2050 - 1 >= 0 ? "+" : "")}{pct(proj.stretch / 2050 - 1)} vs 2025 · beats target by {pct(proj.stretch / target.unique_external_visitors_goal - 1)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs uppercase tracking-wide text-slate-400">Projection is live</div>
          <p className="text-xs text-slate-400 mt-2 leading-5">
            Computed from each campaign&apos;s planned budget × observed 2025 conversion rates with saturation.
            Edit budgets on <Link className="text-indigo-400 underline" href="/campaigns">Campaigns</Link> and see these numbers move.
          </p>
        </div>
      </div>

      {/* Funnel + trend */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <h3 className="text-sm font-medium text-slate-300 mb-3">Full growth funnel</h3>
          <FunnelBars
            stages={[
              { label: "Impressions", value: f.impressions, anonymous: true },
              { label: "Clicks", value: f.clicks, anonymous: true, pctOfPrev: +(f.clicks / f.impressions * 100).toFixed(1), note: "CTR" },
              { label: "Platform reach", value: f.reach, anonymous: true, note: "not unique people" },
              { label: "Landing sessions", value: f.sessions, anonymous: true },
              { label: "Registration starts", value: f.reg_starts, anonymous: true },
              { label: "Identified people", value: f.external_people },
              { label: "Registrations", value: f.registrations, pctOfPrev: +(f.registrations / f.external_people * 100).toFixed(1), note: "of people" },
              { label: "Confirmed", value: f.confirmed, pctOfPrev: +(f.confirm_rate * 100).toFixed(1), note: "confirm rate" },
              { label: "Attended ✓", value: f.attended, pctOfPrev: +(f.showup_rate * 100).toFixed(1), note: "show-up" },
            ]}
          />
        </div>
        <TrendChart data={trend} />
      </div>

      {/* Campaign table */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-slate-300">Campaign efficiency (2025 actuals)</h3>
          <Link href="/campaigns" className="text-xs text-indigo-400 underline">Edit budgets →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-slate-400 text-left border-b border-slate-800">
              <tr>
                <th className="py-2 pr-3">Campaign</th>
                <th className="py-2 pr-3">Spend</th>
                <th className="py-2 pr-3">Regs</th>
                <th className="py-2 pr-3">Confirmed</th>
                <th className="py-2 pr-3">Attended</th>
                <th className="py-2 pr-3">Confirm %</th>
                <th className="py-2 pr-3">Show-up %</th>
                <th className="py-2 pr-3">CAC</th>
                <th className="py-2 pr-3">₹/Attendee</th>
              </tr>
            </thead>
            <tbody>
              {camps.map((c) => (
                <tr key={c.campaign_id} className="border-b border-slate-800/60 hover:bg-slate-800/40">
                  <td className="py-2 pr-3 font-medium text-slate-200">{c.campaign_name}</td>
                  <td className="py-2 pr-3">{inr(c.spend)}</td>
                  <td className="py-2 pr-3">{c.registrations.toLocaleString("en-IN")}</td>
                  <td className="py-2 pr-3">{c.confirmed.toLocaleString("en-IN")}</td>
                  <td className="py-2 pr-3">{c.attended.toLocaleString("en-IN")}</td>
                  <td className={`py-2 pr-3 ${c.confirm_rate >= 0.9 ? "text-emerald-400" : "text-amber-400"}`}>{pct(c.confirm_rate)}</td>
                  <td className={`py-2 pr-3 ${c.showup_rate >= 0.75 ? "text-emerald-400" : c.showup_rate < 0.55 ? "text-rose-400" : "text-amber-400"}`}>{pct(c.showup_rate)}</td>
                  <td className="py-2 pr-3">{inr(c.cac)}</td>
                  <td className={`py-2 pr-3 ${c.cost_per_attendee <= 110 ? "text-emerald-400" : c.cost_per_attendee >= 250 ? "text-rose-400" : ""}`}>{inr(c.cost_per_attendee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">
          Green = efficient / high-trust channels; red = expensive or low show-up. All spend from posted campaign ledger; attendance = admitted + verified distinct persons.
        </p>
      </div>
    </div>
  );
}
