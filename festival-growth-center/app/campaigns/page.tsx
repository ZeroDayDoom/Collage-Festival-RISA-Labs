import { getCampaignPerformance } from "@/lib/db";
import CampaignTable from "@/components/CampaignTable";

export const dynamic = "force-dynamic";

export default function CampaignsPage() {
  const camps = getCampaignPerformance();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Campaign Management</h1>
        <p className="text-sm text-slate-400">
          Set 2026 planned budgets and pause/resume campaigns — the dashboard projection and AI copilot update instantly.
        </p>
      </div>
      <CampaignTable initial={camps} />
    </div>
  );
}
