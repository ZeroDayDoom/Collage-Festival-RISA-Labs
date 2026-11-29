import TaskBoard from "@/components/TaskBoard";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function TasksPage() {
  const tasks = getDb().prepare(`SELECT * FROM tasks ORDER BY priority DESC, due_date ASC`).all();
  return (
    <div className="space-y-5">
      <section className="panel panel-glow relative overflow-hidden">
        <div className="absolute inset-0 opacity-30 pointer-events-none"
          style={{ background: "radial-gradient(600px 200px at 10% 0%, rgba(34,211,238,0.18), transparent 60%)" }} />
        <div className="relative p-6">
          <div className="text-[10px] font-bold tracking-[0.24em] uppercase text-[var(--ink-dim)] mb-1">Crew operations</div>
          <h1 className="font-display text-4xl text-[var(--ink)]">The Crew <span className="text-aurora">Board</span></h1>
          <p className="text-[12.5px] text-[var(--ink-dim)] mt-2 max-w-2xl">
            Every task behind the five strategic bets — including ones the AI analyst drafted after you approved them.
          </p>
        </div>
      </section>
      <TaskBoard initial={JSON.parse(JSON.stringify(tasks))} />
    </div>
  );
}
