"use client";

import { useState } from "react";

interface Task {
  id: number;
  title: string;
  description: string;
  owner_name: string;
  status: string;
  priority: string;
  due_date: string | null;
  bet: string;
}

const COLUMNS = [
  { key: "todo", label: "Backstage" },
  { key: "in_progress", label: "On stage" },
  { key: "done", label: "Wrapped" },
];

const ACCENT: Record<string, string> = {
  high: "#fb7185",
  medium: "#fbbf24",
  low: "#a99cc9",
};

export default function TaskBoard({ initial }: { initial: Task[] }) {
  const [tasks, setTasks] = useState<Task[]>(initial);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", owner_name: "", priority: "medium", due_date: "", bet: "" });

  async function move(task: Task, status: string) {
    setTasks((ts) => ts.map((t) => (t.id === task.id ? { ...t, status } : t)));
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  }

  async function remove(id: number) {
    setTasks((ts) => ts.filter((t) => t.id !== id));
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const t = await res.json();
      setTasks((ts) => [...ts, t]);
      setForm({ title: "", description: "", owner_name: "", priority: "medium", due_date: "", bet: "" });
      setShowForm(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="text-[11px] tracking-[0.14em] uppercase text-[rgba(169,156,201,0.6)]">{tasks.length} tasks · changes persist to the database</div>
        <button onClick={() => setShowForm((s) => !s)} className="btn-fest">
          {showForm ? "✕ Close" : "+ New task"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={create} className="panel p-4 grid md:grid-cols-2 gap-3">
          <input required placeholder="Task title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="input-fest md:col-span-2" />
          <input placeholder="What needs doing, and why" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-fest md:col-span-2" />
          <input placeholder="Owner" value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
            className="input-fest" />
          <input placeholder="Bet (e.g. Bet 1: Reconfirmation)" value={form.bet} onChange={(e) => setForm({ ...form, bet: e.target.value })}
            className="input-fest" />
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="input-fest">
            <option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option>
          </select>
          <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="input-fest" />
          <button type="submit" className="btn-fest md:col-span-2 justify-center">Create task</button>
        </form>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        {COLUMNS.map((col, ci) => (
          <div key={col.key} className="panel p-3.5">
            <div className="flex items-center justify-between mb-3">
              <div className="font-display text-sm tracking-wide" style={{ color: ["#a99cc9", "#fbbf24", "#4ade80"][ci] }}>
                {col.label}
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--line)] text-[var(--ink-dim)]">
                {tasks.filter((t) => t.status === col.key).length}
              </span>
            </div>
            <div className="space-y-2.5">
              {tasks.filter((t) => t.status === col.key).map((t) => (
                <div key={t.id} className="rounded-xl border border-[var(--line)] bg-[rgba(10,5,20,0.55)] p-3" style={{ borderLeft: `3px solid ${ACCENT[t.priority] ?? "#a99cc9"}` }}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[13px] font-semibold text-[var(--ink)] leading-snug">{t.title}</div>
                    <button onClick={() => remove(t.id)} className="text-[var(--ink-dim)] hover:text-rose-400 text-xs leading-none">✕</button>
                  </div>
                  {t.description && <div className="text-[11px] text-[var(--ink-dim)] mt-1 leading-snug">{t.description}</div>}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <span className="text-[9px] font-bold tracking-[0.12em] uppercase px-1.5 py-0.5 rounded border"
                      style={{ color: ACCENT[t.priority], borderColor: `${ACCENT[t.priority]}55`, background: `${ACCENT[t.priority]}12` }}>
                      {t.priority}
                    </span>
                    {t.owner_name && <span className="text-[9px] tracking-[0.1em] uppercase px-1.5 py-0.5 rounded border border-[var(--line)] text-[var(--ink-dim)]">{t.owner_name}</span>}
                    {t.bet && <span className="text-[9px] tracking-[0.1em] uppercase px-1.5 py-0.5 rounded border border-fuchsia-500/40 text-fuchsia-300 bg-fuchsia-500/10">{t.bet}</span>}
                    {t.due_date && <span className="text-[10px] text-[var(--ink-dim)] px-1 py-0.5">due {t.due_date}</span>}
                  </div>
                  <div className="flex gap-1.5 mt-2.5">
                    {COLUMNS.filter((c) => c.key !== t.status).map((c) => (
                      <button key={c.key} onClick={() => move(t, c.key)} className="btn-ghost">
                        → {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
