import { getCampaignPerformance } from "@/lib/db";
import CampaignTable from "@/components/CampaignTable";

export const dynamic = "force-dynamic";

export default function CampaignsPage() {
  const camps = getCampaignPerformance();
  return (
    <div className="space-y-5">
      <section className="panel panel-glow relative overflow-hidden">
        <div className="absolute inset-0 opacity-30 pointer-events-none"
          style={{ background: "radial-gradient(600px 200px at 90% 0%, rgba(251,191,36,0.25), transparent 60%)" }} />
        <div className="relative p-6">
          <div className="text-[10px] font-bold tracking-[0.24em] uppercase text-[var(--ink-dim)] mb-1">Funding desk</div>
          <h1 className="font-display text-4xl text-[var(--ink)]">Campaign <span className="text-aurora">Funding</span></h1>
          <p className="text-[12.5px] text-[var(--ink-dim)] mt-2 max-w-2xl">
            Set 2026 planned budgets and pause/resume campaigns — the projection, the pacing tiles and the AI analyst all re-run the moment you save.
          </p>
        </div>
      </section>
      <CampaignTable initial={camps} />
    </div>
  );
}
