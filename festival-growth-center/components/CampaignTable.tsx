"use client";

import { useState } from "react";
import { inr } from "@/components/Kpi";
import type { CampaignPerf } from "@/lib/db";

export default function CampaignTable({ initial }: { initial: CampaignPerf[] }) {
  const [rows, setRows] = useState(initial);
  const [saved, setSaved] = useState<string | null>(null);

  async function save(id: string, patch: { budget_inr?: number; active?: boolean }) {
    const res = await fetch(`/api/campaigns/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const updated = await res.json();
      setRows((rs) => rs.map((r) => (r.campaign_id === id ? { ...r, budget_inr: updated.budget_inr, active: updated.active } : r)));
      setSaved(id);
      setTimeout(() => setSaved(null), 1500);
    }
  }

  const totalPlanned = rows.filter((r) => r.active).reduce((s, r) => s + r.budget_inr, 0);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="text-sm text-slate-300">
          Total planned budget (active): <span className={`font-semibold ${totalPlanned > 300000 ? "text-rose-400" : "text-emerald-400"}`}>{inr(totalPlanned)}</span>
          <span className="text-slate-500"> / {inr(300000)} approved</span>
        </div>
        {saved && <span className="text-xs text-emerald-400">Saved ✓ analytics re-projected</span>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-slate-400 text-left border-b border-slate-800">
            <tr>
              <th className="py-2 pr-3">Campaign</th>
              <th className="py-2 pr-3">Channel</th>
              <th className="py-2 pr-3">Owner</th>
              <th className="py-2 pr-3">2025 spend</th>
              <th className="py-2 pr-3">2025 ₹/attendee</th>
              <th className="py-2 pr-3">Planned 2026 budget</th>
              <th className="py-2 pr-3">Active</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.campaign_id} className="border-b border-slate-800/60">
                <td className="py-2 pr-3 font-medium text-slate-200">{c.campaign_name}</td>
                <td className="py-2 pr-3 text-slate-400">{c.channel}</td>
                <td className="py-2 pr-3 text-slate-400">{c.owner_name}</td>
                <td className="py-2 pr-3">{inr(c.spend)}</td>
                <td className={`py-2 pr-3 ${c.cost_per_attendee <= 110 ? "text-emerald-400" : c.cost_per_attendee >= 250 ? "text-rose-400" : ""}`}>
                  {c.attended ? inr(c.cost_per_attendee) : "—"}
                </td>
                <td className="py-2 pr-3">
                  <input
                    type="number"
                    defaultValue={c.budget_inr}
                    min={0}
                    step={1000}
                    className="w-28 bg-slate-800 border border-slate-700 rounded-md px-2 py-1 text-xs"
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (v !== c.budget_inr && v >= 0) save(c.campaign_id, { budget_inr: v });
                    }}
                  />
                </td>
                <td className="py-2 pr-3">
                  <button
                    onClick={() => save(c.campaign_id, { active: !c.active })}
                    className={`px-2 py-1 rounded-md text-[11px] border ${c.active ? "border-emerald-700 bg-emerald-900/40 text-emerald-300" : "border-slate-700 bg-slate-800 text-slate-400"}`}
                  >
                    {c.active ? "Active" : "Paused"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-slate-500 mt-3">
        Budget edits persist to the database and immediately re-drive the projection on the Dashboard and the AI copilot&apos;s answers.
      </p>
    </div>
  );
}
