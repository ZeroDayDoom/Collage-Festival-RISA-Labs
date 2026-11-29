import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const tasks = getDb().prepare(`SELECT * FROM tasks ORDER BY priority DESC, due_date ASC`).all();
  return Response.json(tasks);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, description, owner_name, priority, due_date, bet } = body;
  if (!title || typeof title !== "string") {
    return Response.json({ error: "title is required" }, { status: 400 });
  }
  const res = getDb()
    .prepare(
      `INSERT INTO tasks (title, description, owner_name, status, priority, due_date, bet)
       VALUES (?,?,?,?,?,?,?)`
    )
    .run(title, description ?? "", owner_name ?? "", "todo", priority ?? "medium", due_date ?? null, bet ?? "");
  const task = getDb().prepare(`SELECT * FROM tasks WHERE id=?`).get(res.lastInsertRowid);
  return Response.json(task, { status: 201 });
}
