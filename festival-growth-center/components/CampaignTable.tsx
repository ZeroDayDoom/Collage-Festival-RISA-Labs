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
  const over = totalPlanned > 300000;

  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="text-[12px] text-[var(--ink-dim)]">
          Total committed to active campaigns:{" "}
          <span className="font-display text-lg" style={{ color: over ? "#fb7185" : "#4ade80" }}>{inr(totalPlanned)}</span>
          <span className="text-[var(--ink-dim)]"> / {inr(300000)} approved</span>
        </div>
        {saved && <span className="pill pill-live"><span className="dot" /> Saved · analytics re-projected</span>}
      </div>
      <div className="overflow-x-auto">
        <table className="lineup-table w-full">
          <thead>
            <tr>
              <th>On the bill</th><th>Stage</th><th>Owner</th><th>2025 burn</th><th>2025 ₹/head</th><th>2026 budget</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.campaign_id}>
                <td className="font-semibold">{c.campaign_name}</td>
                <td className="text-[10px] tracking-[0.14em] uppercase text-[rgba(169,156,201,0.7)]">{c.channel}</td>
                <td className="text-[var(--ink-dim)]">{c.owner_name}</td>
                <td>{inr(c.spend)}</td>
                <td className="font-bold" style={{ color: c.cost_per_attendee <= 110 ? "#4ade80" : c.cost_per_attendee >= 250 ? "#fb7185" : "inherit" }}>
                  {c.attended ? inr(c.cost_per_attendee) : "—"}
                </td>
                <td>
                  <input
                    type="number"
                    defaultValue={c.budget_inr}
                    min={0}
                    step={1000}
                    className="input-fest w-28"
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (v !== c.budget_inr && v >= 0) save(c.campaign_id, { budget_inr: v });
                    }}
                  />
                </td>
                <td>
                  <button
                    onClick={() => save(c.campaign_id, { active: !c.active })}
                    className="pill"
                    style={{
                      color: c.active ? "#86efac" : "#a99cc9",
                      borderColor: c.active ? "rgba(74,222,128,0.4)" : "rgba(168,130,255,0.3)",
                      background: c.active ? "rgba(34,197,94,0.12)" : "transparent",
                    }}
                  >
                    <span className="dot" style={{ background: c.active ? "#4ade80" : "#6b5b95", boxShadow: c.active ? "0 0 8px #4ade80" : "none", animation: c.active ? "pulse 1.8s ease-in-out infinite" : "none" }} />
                    {c.active ? "On stage" : "Off stage"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[10.5px] text-[rgba(169,156,201,0.6)] mt-4">
        Budget edits persist to the database and immediately re-drive the projection on the Dashboard and the AI analyst&apos;s answers.
      </p>
    </div>
  );
}
