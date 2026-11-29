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
        className="btn-fest fixed bottom-5 right-5 z-50"
      >
        {open ? "✕ Close" : "✨ Ask the Analyst"}
      </button>

      {open && (
        <div className="fixed bottom-20 right-5 z-50 w-[400px] max-w-[calc(100vw-2.5rem)] h-[560px] max-h-[calc(100vh-8rem)] panel flex flex-col overflow-hidden"
          style={{ boxShadow: "0 24px 80px -20px rgba(217,70,239,0.5)" }}>
          <div className="px-4 py-3 border-b border-[var(--line)] bg-[rgba(139,92,246,0.10)]">
            <div className="font-display text-base text-[var(--ink)]">✨ The Growth Analyst</div>
            <div className="text-[10.5px] tracking-[0.08em] text-[var(--ink-dim)]">
              Grounded in the festival database — never generic AI knowledge
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-[11px] text-[var(--ink-dim)]">Ask about performance, diagnosis, or decisions. Try:</p>
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)}
                    className="block w-full text-left text-[11.5px] px-3 py-2 rounded-xl border border-[var(--line)] bg-[rgba(10,5,20,0.5)] hover:border-fuchsia-500/50 hover:bg-fuchsia-500/5 transition">
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[12px] leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white rounded-br-md"
                    : "bg-[rgba(18,8,31,0.9)] border border-[var(--line)] text-[var(--ink)] rounded-bl-md"
                }`}>
                  {m.text}
                  {m.proposedTask && (
                    <div className="mt-2.5 rounded-xl border border-amber-500/50 bg-amber-500/10 p-2.5">
                      <div className="text-[9.5px] font-bold tracking-[0.16em] uppercase text-amber-300 mb-1">Proposed task — needs your approval</div>
                      <div className="font-semibold text-amber-100 text-[12px]">{m.proposedTask.title}</div>
                      {m.proposedTask.description && <div className="text-[11px] text-[var(--ink-dim)] mt-0.5">{m.proposedTask.description}</div>}
                      <div className="text-[10px] text-[var(--ink-dim)] mt-1.5">
                        {m.proposedTask.owner_name && <span>Owner: {m.proposedTask.owner_name} · </span>}
                        Priority: {m.proposedTask.priority ?? "medium"}
                        {m.proposedTask.due_date && <span> · Due {m.proposedTask.due_date}</span>}
                      </div>
                      {m.taskApproved ? (
                        <div className="text-[11px] font-semibold text-emerald-400 mt-2">✓ Task created — see the Crew Board</div>
                      ) : (
                        <button onClick={() => approveTask(i)} className="btn-fest mt-2 !py-1.5 !px-3 !text-[10px]">
                          Approve &amp; create task
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {busy && <div className="text-[11px] text-fuchsia-300 animate-pulse">The analyst is querying the data…</div>}
            {notConfigured && (
              <div className="text-[11px] text-amber-300 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5">
                Add GEMINI_API_KEY to .env.local and restart the dev server.
              </div>
            )}
          </div>

          <div className="p-3 border-t border-[var(--line)] flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask about campaigns, funnel, budgets…"
              className="input-fest flex-1"
            />
            <button onClick={() => send()} disabled={busy} className="btn-fest disabled:opacity-50">Send</button>
          </div>
        </div>
      )}
    </>
  );
}
