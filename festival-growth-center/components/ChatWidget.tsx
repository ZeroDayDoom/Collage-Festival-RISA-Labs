"use client";

import { useState, useRef, useEffect } from "react";

interface Msg {
  role: "user" | "model";
  text: string;
  proposedTask?: ProposedTask | null;
  taskApproved?: boolean;
}
interface ProposedTask {
  title: string;
  description?: string;
  owner_name?: string;
  priority?: string;
  due_date?: string | null;
  bet?: string;
}

const SUGGESTIONS = [
  "How are we tracking against the 2,200 visitor target?",
  "Which campaigns are underperforming and why?",
  "Where should I spend the next ₹20,000?",
  "Draft a task to fix the no-show problem",
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [notConfigured, setNotConfigured] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, open]);

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    setInput("");
    const history: Msg[] = [...messages, { role: "user", text: content }];
    setMessages(history);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.filter((m) => m.text).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsKey) setNotConfigured(true);
        setMessages([...history, { role: "model", text: `⚠️ ${data.error ?? "Request failed"}` }]);
      } else {
        setMessages([...history, { role: "model", text: data.reply ?? "", proposedTask: data.proposedTask ?? null }]);
      }
    } catch {
      setMessages([...history, { role: "model", text: "⚠️ Network error — is the dev server running?" }]);
    } finally {
      setBusy(false);
    }
  }

  async function approveTask(msgIdx: number) {
    const msg = messages[msgIdx];
    if (!msg.proposedTask) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(msg.proposedTask),
    });
    if (res.ok) {
      setMessages((ms) => ms.map((m, i) => (i === msgIdx ? { ...m, taskApproved: true } : m)));
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-50 h-13 w-13 rounded-full bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-900/50 px-4 py-3 text-sm font-semibold transition"
      >
        {open ? "✕ Close" : "✨ Copilot"}
      </button>

      {open && (
        <div className="fixed bottom-20 right-5 z-50 w-[400px] max-w-[calc(100vw-2.5rem)] h-[560px] max-h-[calc(100vh-7rem)] rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/80">
            <div className="text-sm font-semibold">✨ AI Growth Copilot</div>
            <div className="text-[11px] text-slate-400">Grounded in the festival database — not generic knowledge</div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-xs text-slate-400">Ask about performance, diagnoses, or decisions. Try:</p>
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)}
                    className="block w-full text-left text-xs px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-800 transition">
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-5 whitespace-pre-wrap ${
                  m.role === "user" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-200"
                }`}>
                  {m.text}
                  {m.proposedTask && (
                    <div className="mt-2 rounded-lg border border-amber-700/60 bg-amber-950/30 p-2.5">
                      <div className="text-[10px] uppercase tracking-wide text-amber-300 mb-1">Proposed task — your confirmation needed</div>
                      <div className="font-medium text-amber-100">{m.proposedTask.title}</div>
                      {m.proposedTask.description && <div className="text-[11px] text-slate-300 mt-0.5">{m.proposedTask.description}</div>}
                      <div className="text-[10px] text-slate-400 mt-1">
                        {m.proposedTask.owner_name && <span>Owner: {m.proposedTask.owner_name} · </span>}
                        Priority: {m.proposedTask.priority ?? "medium"}
                        {m.proposedTask.due_date && <span> · Due {m.proposedTask.due_date}</span>}
                      </div>
                      {m.taskApproved ? (
                        <div className="text-[11px] text-emerald-400 mt-1.5">✓ Task created — see Execution Board</div>
                      ) : (
                        <button onClick={() => approveTask(i)}
                          className="mt-1.5 text-[11px] px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium">
                          Approve &amp; create task
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {busy && <div className="text-xs text-slate-500 animate-pulse">Copilot is querying the data…</div>}
            {notConfigured && (
              <div className="text-[11px] text-amber-300 rounded-lg border border-amber-800 bg-amber-950/30 p-2">
                Add GEMINI_API_KEY to .env.local and restart the dev server.
              </div>
            )}
          </div>

          <div className="p-3 border-t border-slate-800 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask about campaigns, funnel, budgets…"
              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs"
            />
            <button onClick={() => send()} disabled={busy}
              className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-medium">
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
}
