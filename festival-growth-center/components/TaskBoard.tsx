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
  { key: "todo", label: "To do" },
  { key: "in_progress", label: "In progress" },
  { key: "done", label: "Done" },
];

const priorityColor: Record<string, string> = {
  high: "text-rose-300 border-rose-800 bg-rose-950/40",
  medium: "text-amber-300 border-amber-800 bg-amber-950/40",
  low: "text-slate-300 border-slate-700 bg-slate-800/60",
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
        <div className="text-xs text-slate-500">{tasks.length} tasks · changes persist to the database</div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-xs px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 transition font-medium"
        >
          + New task
        </button>
      </div>

      {showForm && (
        <form onSubmit={create} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 grid md:grid-cols-2 gap-3">
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm md:col-span-2" />
          <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm md:col-span-2" />
          <input placeholder="Owner" value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
            className="bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm" />
          <input placeholder="Bet (e.g. Bet 1: Reconfirmation)" value={form.bet} onChange={(e) => setForm({ ...form, bet: e.target.value })}
            className="bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm" />
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}
            className="bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm">
            <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select>
          <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            className="bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm" />
          <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 rounded-md px-4 py-2 text-sm font-medium md:col-span-2">
            Create task
          </button>
        </form>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        {COLUMNS.map((col) => (
          <div key={col.key} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
            <div className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-3">
              {col.label} ({tasks.filter((t) => t.status === col.key).length})
            </div>
            <div className="space-y-2">
              {tasks.filter((t) => t.status === col.key).map((t) => (
                <div key={t.id} className="rounded-lg border border-slate-800 bg-slate-900 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-medium text-slate-200">{t.title}</div>
                    <button onClick={() => remove(t.id)} className="text-slate-600 hover:text-rose-400 text-xs">✕</button>
                  </div>
                  {t.description && <div className="text-[11px] text-slate-400 mt-1">{t.description}</div>}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${priorityColor[t.priority]}`}>{t.priority}</span>
                    {t.owner_name && <span className="text-[10px] px-1.5 py-0.5 rounded border border-slate-700 bg-slate-800/60 text-slate-300">{t.owner_name}</span>}
                    {t.bet && <span className="text-[10px] px-1.5 py-0.5 rounded border border-indigo-800 bg-indigo-950/40 text-indigo-300">{t.bet}</span>}
                    {t.due_date && <span className="text-[10px] px-1.5 py-0.5 text-slate-400">due {t.due_date}</span>}
                  </div>
                  <div className="flex gap-1 mt-2">
                    {COLUMNS.filter((c) => c.key !== t.status).map((c) => (
                      <button key={c.key} onClick={() => move(t, c.key)}
                        className="text-[10px] px-2 py-0.5 rounded border border-slate-700 text-slate-400 hover:bg-slate-800">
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
