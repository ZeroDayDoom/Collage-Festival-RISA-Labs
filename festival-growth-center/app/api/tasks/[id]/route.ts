import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const allowed = ["title", "description", "owner_name", "status", "priority", "due_date", "bet"];
  const sets: string[] = [];
  const vals: any[] = [];
  for (const k of allowed) {
    if (k in body) {
      sets.push(`${k} = ?`);
      vals.push(body[k]);
    }
  }
  if (!sets.length) return Response.json({ error: "nothing to update" }, { status: 400 });
  sets.push(`updated_at = datetime('now')`);
  getDb().prepare(`UPDATE tasks SET ${sets.join(", ")} WHERE id = ?`).run(...vals, Number(id));
  const task = getDb().prepare(`SELECT * FROM tasks WHERE id = ?`).get(Number(id));
  if (!task) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(task);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  getDb().prepare(`DELETE FROM tasks WHERE id = ?`).run(Number(id));
  return Response.json({ ok: true });
}
