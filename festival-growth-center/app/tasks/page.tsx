import TaskBoard from "@/components/TaskBoard";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function TasksPage() {
  const tasks = getDb().prepare(`SELECT * FROM tasks ORDER BY priority DESC, due_date ASC`).all();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Execution Board</h1>
        <p className="text-sm text-slate-400">
          Tasks behind the five strategic bets — including ones created through the AI copilot after your confirmation.
        </p>
      </div>
      <TaskBoard initial={JSON.parse(JSON.stringify(tasks))} />
    </div>
  );
}
