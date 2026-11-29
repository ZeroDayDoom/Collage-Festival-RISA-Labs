import Link from "next/link";
import { KpiTile, inr, pct } from "@/components/Kpi";
import { FunnelBars, TrendChart } from "@/components/Charts";
import Countdown from "@/components/Countdown";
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
    <div className="space-y-7">
      {/* ===== HERO ===== */}
      <section className="panel panel-glow relative overflow-hidden">
        <div className="absolute inset-0 opacity-40 pointer-events-none"
          style={{ background: "radial-gradient(700px 260px at 85% 0%, rgba(225,78,202,0.35), transparent 60%), radial-gradient(500px 240px at 10% 100%, rgba(139,92,246,0.35), transparent 60%)" }} />
        <div className="relative p-7 flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-[10px] font-bold tracking-[0.24em] uppercase text-[var(--ink-dim)]">
                Challenge A · Attendee Growth · Internal
              </span>
            </div>
            <h1 className="font-display text-5xl md:text-6xl text-[var(--ink)]">
              CampusFest <span className="text-aurora">Mumbai</span>
            </h1>
            <p className="mt-2 text-[13px] text-[var(--ink-dim)] max-w-xl">
              Two days. One ground. {proj.stretch.toLocaleString("en-IN")} people if every bet fires.
              This is the backstage board your growth crew runs the campaign from — every rupee, every registration, every threshold.
            </p>
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <span className="font-display text-base px-3 py-1.5 rounded-lg border border-[rgba(251,191,36,0.45)] text-[#fbbf24] bg-[rgba(251,191,36,0.08)]">
                Next edition · Apr 10 – 11 · Powai
              </span>
              <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[var(--ink-dim)]">Gates open in</span>
              <Countdown />
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold tracking-[0.24em] uppercase text-[var(--ink-dim)] mb-1">Target in effect</div>
            <div className="font-display text-lg text-[var(--ink)]">{target.target_version}</div>
            <div className="text-[11px] text-[var(--ink-dim)] mt-0.5">
              from {new Date(target.effective_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} ·
              goal {target.unique_external_visitors_goal.toLocaleString("en-IN")} on the ground · {inr(target.marketing_budget_inr)} cap
            </div>
          </div>
        </div>
      </section>

      {/* ===== KPI PASSES ===== */}
      <div className="sparkle-divider">The vitals</div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile label="On the ground" value={f.attended.toLocaleString("en-IN")}
          stamp={attVsTarget >= 1 ? "Hit" : `${pct(attVsTarget)}`}
          sub={`${pct(attVsTarget)} of ${target.unique_external_visitors_goal.toLocaleString("en-IN")} visitor goal`}
          tone={attVsTarget >= 1 ? "good" : "warn"} progress={attVsTarget} />
        <KpiTile label="Registrations" value={f.registrations.toLocaleString("en-IN")}
          stamp={regVsTarget >= 1 ? "Hit" : "Short"}
          sub={`${pct(regVsTarget)} of ${target.registration_goal.toLocaleString("en-IN")} goal`}
          tone={regVsTarget >= 1 ? "good" : "bad"} progress={regVsTarget} />
        <KpiTile label="Confirmed" value={f.confirmed.toLocaleString("en-IN")}
          sub={`${pct(f.confirm_rate)} confirm rate — 450 ghosts to recover`} />
        <KpiTile label="Show-up" value={pct(f.showup_rate)}
          stamp="Key"
          sub="the single leak worth ₹₹₹" tone={f.showup_rate >= 0.75 ? "good" : "warn"} />
        <KpiTile label="Burned" value={inr(f.spend)}
          sub={`CAC ${inr(f.cac)} · ${inr(f.cost_per_attendee)}/head`} />
        <KpiTile label="Budget pacing" value={pct(pacing.pacing_pct)}
          sub={`${inr(pacing.spend_to_date)} of ${inr(pacing.total_budget)}`}
          tone={pacing.pacing_pct > 1 ? "bad" : "default"} progress={pacing.pacing_pct} />
      </div>

      {/* ===== THE PLAN (projection) ===== */}
      <div className="sparkle-divider">The plan — where this campaign lands</div>
      <div className="grid md:grid-cols-3 gap-3">
        <div className="panel p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 px-3 py-1 text-[9px] font-bold tracking-[0.18em] uppercase bg-[rgba(139,92,246,0.2)] text-violet-300 rounded-bl-lg">Reallocation only</div>
          <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-violet-300">Base camp</div>
          <div className="font-display text-4xl text-violet-200 mt-1">{proj.base.toLocaleString("en-IN")}</div>
          <div className="text-[11px] text-[var(--ink-dim)] mt-1.5">
            attendees · {(proj.base / 2050 - 1 >= 0 ? "+" : "")}{pct(proj.base / 2050 - 1)} vs 2025 · target beaten by {pct(proj.base / target.unique_external_visitors_goal - 1)}
          </div>
        </div>
        <div className="panel p-5 relative overflow-hidden" style={{ boxShadow: "0 0 40px -12px rgba(217,70,239,0.5)" }}>
          <div className="absolute top-0 right-0 px-3 py-1 text-[9px] font-bold tracking-[0.18em] uppercase bg-[rgba(225,78,202,0.25)] text-fuchsia-200 rounded-bl-lg">5 bets firing</div>
          <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-fuchsia-300">The stretch</div>
          <div className="font-display text-4xl text-fuchsia-200 mt-1">{proj.stretch.toLocaleString("en-IN")}</div>
          <div className="text-[11px] text-[var(--ink-dim)] mt-1.5">
            {(proj.stretch / 2050 - 1 >= 0 ? "+" : "")}{pct(proj.stretch / 2050 - 1)} vs 2025 · clears the official target by {pct(proj.stretch / target.unique_external_visitors_goal - 1)}
          </div>
        </div>
        <div className="panel p-5">
          <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[var(--ink-dim)]">Why it moves</div>
          <p className="text-[11.5px] text-[var(--ink-dim)] mt-2 leading-relaxed">
            Computed live from each campaign&apos;s planned budget × its observed 2025 conversion rates, with saturation.
            Move money on <Link className="text-fuchsia-300 underline underline-offset-2" href="/campaigns">Campaigns</Link> — these numbers move with it. The copilot runs the same model.
          </p>
        </div>
      </div>

      {/* ===== JOURNEY + MOMENTUM ===== */}
      <div className="sparkle-divider">The journey — from noise to the front gate</div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="panel p-5">
          <FunnelBars
            stages={[
              { label: "Impressions", value: f.impressions, anonymous: true },
              { label: "Clicks", value: f.clicks, anonymous: true, pctOfPrev: +(f.clicks / f.impressions * 100).toFixed(1), note: "CTR" },
              { label: "Platform reach", value: f.reach, anonymous: true, note: "not unique people" },
              { label: "Landing sessions", value: f.sessions, anonymous: true },
              { label: "Reg starts", value: f.reg_starts, anonymous: true },
              { label: "Identified", value: f.external_people, note: "real humans" },
              { label: "Registered", value: f.registrations, pctOfPrev: +(f.registrations / f.external_people * 100).toFixed(1), note: "of people" },
              { label: "Confirmed", value: f.confirmed, pctOfPrev: +(f.confirm_rate * 100).toFixed(1), note: "confirm rate" },
              { label: "Attended ✓", value: f.attended, pctOfPrev: +(f.showup_rate * 100).toFixed(1), note: "show-up" },
            ]}
          />
          <p className="text-[10px] text-[rgba(169,156,201,0.6)] mt-3">
            Grey bars = anonymous platform events (not people). Lit bars = distinct external humans, verified at the gate.
          </p>
        </div>
        <TrendChart data={trend} />
      </div>

      {/* ===== THE LINEUP ===== */}
      <div className="sparkle-divider">The lineup — campaigns, ranked by burn</div>
      <div className="panel p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <p className="text-[11px] text-[var(--ink-dim)]">
            Green = trust channels that show up. Red = expensive or flaky. The full story on <Link href="/campaigns" className="text-fuchsia-300 underline underline-offset-2">Campaigns →</Link>
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="lineup-table w-full">
            <thead>
              <tr>
                <th>On the bill</th><th>Burn</th><th>Regs</th><th>Confirmed</th><th>Attended</th><th>Confirm</th><th>Show-up</th><th>CAC</th><th>₹ / Head</th>
              </tr>
            </thead>
            <tbody>
              {camps.map((c, i) => (
                <tr key={c.campaign_id}>
                  <td className="font-semibold">
                    <span className="text-[var(--ink-dim)] mr-2 font-display text-sm">{String(i + 1).padStart(2, "0")}</span>
                    {c.campaign_name}
                    <span className="ml-2 text-[9px] tracking-[0.14em] uppercase text-[rgba(169,156,201,0.55)]">{c.channel}</span>
                  </td>
                  <td>{inr(c.spend)}</td>
                  <td>{c.registrations.toLocaleString("en-IN")}</td>
                  <td>{c.confirmed.toLocaleString("en-IN")}</td>
                  <td className="font-semibold text-amber-300">{c.attended.toLocaleString("en-IN")}</td>
                  <td style={{ color: c.confirm_rate >= 0.9 ? "#4ade80" : "#fbbf24" }}>{pct(c.confirm_rate)}</td>
                  <td className="font-semibold" style={{ color: c.showup_rate >= 0.75 ? "#4ade80" : c.showup_rate < 0.55 ? "#fb7185" : "#fbbf24" }}>{pct(c.showup_rate)}</td>
                  <td>{inr(c.cac)}</td>
                  <td className="font-bold" style={{ color: c.cost_per_attendee <= 110 ? "#4ade80" : c.cost_per_attendee >= 250 ? "#fb7185" : "inherit" }}>{inr(c.cost_per_attendee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
