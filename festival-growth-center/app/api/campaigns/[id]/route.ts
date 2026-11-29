import { NextRequest } from "next/server";
import { getDb } from "@/lib/db";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const allowed = ["budget_inr", "active"];
  const sets: string[] = [];
  const vals: any[] = [];
  for (const k of allowed) {
    if (k in body) {
      sets.push(`${k} = ?`);
      vals.push(k === "active" ? (body[k] ? 1 : 0) : Number(body[k]));
    }
  }
  if (!sets.length) return Response.json({ error: "nothing to update" }, { status: 400 });
  getDb().prepare(`UPDATE campaigns SET ${sets.join(", ")} WHERE campaign_id = ?`).run(...vals, id);
  const c = getDb().prepare(`SELECT * FROM campaigns WHERE campaign_id = ?`).get(id);
  if (!c) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(c);
}
