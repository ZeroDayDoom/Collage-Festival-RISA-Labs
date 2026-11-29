import { NextRequest } from "next/server";
import { GoogleGenAI, Type, type FunctionDeclaration } from "@google/genai";
import {
  getFunnelSummary, getCampaignPerformance, getDailyTrend,
  getBudgetPacing, projectAttendees, getTargets, getDb,
} from "@/lib/db";

const MODEL_CHAIN = (process.env.GEMINI_MODELS ??
  "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.6-flash,gemini-3.5-flash,gemini-3.8-flash,gemini-3.7-flash,gemini-flash-latest")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
// Multiple keys (comma-separated) rotate across AI Studio projects — each has its own daily quota.
const API_KEYS = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// ---------- Tool implementations (grounded in the actual DB) ----------
function toolResult(name: string, args: any): any {
  switch (name) {
    case "get_funnel_summary": {
      const f = getFunnelSummary();
      const t = getTargets().at(-1)!;
      return {
        funnel_2025_actuals: {
          impressions: f.impressions, clicks: f.clicks, platform_reach_not_unique_people: f.reach,
          landing_sessions: f.sessions, registration_starts: f.reg_starts,
          external_people: f.external_people, registrations: f.registrations,
          confirmed: f.confirmed, attended: f.attended,
          spend_inr: f.spend, cac_per_registration: Math.round(f.cac), cost_per_attendee: Math.round(f.cost_per_attendee),
          reg_rate_from_sessions_pct: +(f.reg_rate_from_sessions * 100).toFixed(1),
          confirm_rate_pct: +(f.confirm_rate * 100).toFixed(1),
          showup_rate_pct: +(f.showup_rate * 100).toFixed(1),
        },
        official_targets_revised_plan: t,
        note: "Impressions/reach/sessions/starts are anonymous events, NOT unique people. Registrations/confirmed/attended count distinct EXTERNAL people only (dataset target semantics). Attended = admitted+verified distinct external persons.",
      };
    }
    case "get_campaign_performance": {
      const rows = getCampaignPerformance().map((c) => ({
        campaign_id: c.campaign_id, campaign_name: c.campaign_name, channel: c.channel, owner: c.owner_name,
        active: !!c.active, planned_budget_inr: c.budget_inr, spend_2025_inr: Math.round(c.spend),
        registrations: c.registrations, confirmed: c.confirmed, attended: c.attended,
        confirm_rate_pct: +(c.confirm_rate * 100).toFixed(1), showup_rate_pct: +(c.showup_rate * 100).toFixed(1),
        cac_per_registration: Math.round(c.cac), cost_per_attendee: Math.round(c.cost_per_attendee),
      }));
      return { campaigns: rows };
    }
    case "get_daily_trend": {
      const rows = getDailyTrend().slice(-21);
      return { last_21_days: rows, note: "daily spend (INR), landing sessions and registrations; cumulative_regs is total to date" };
    }
    case "get_budget_pacing": {
      return getBudgetPacing();
    }
    case "get_projection": {
      return {
        ...projectAttendees(),
        note: "Projection = per-channel observed 2025 conversion rates applied to current planned budgets with saturation; stretch adds reconfirmation + referral + partnership motions. 2025 actual was 2,050 verified external attendees; official target 2,200 unique external visitors.",
      };
    }
    case "get_targets": {
      return { target_versions: getTargets() };
    }
    case "get_tasks": {
      const tasks = getDb().prepare(`SELECT * FROM tasks ORDER BY status, priority DESC, due_date`).all();
      return { tasks };
    }
    case "propose_task": {
      // Does NOT insert — UI asks the user to confirm first.
      return {
        proposed_task: {
          title: args.title,
          description: args.description ?? "",
          owner_name: args.owner_name ?? "",
          priority: args.priority ?? "medium",
          due_date: args.due_date ?? null,
          bet: args.bet ?? "",
        },
        status: "awaiting_user_confirmation",
      };
    }
    case "update_task_status": {
      const id = Number(args.id);
      const status = String(args.status);
      if (!["todo", "in_progress", "done"].includes(status)) return { error: "status must be todo|in_progress|done" };
      const r = getDb().prepare(`UPDATE tasks SET status=?, updated_at=datetime('now') WHERE id=?`).run(status, id);
      if (!r.changes) return { error: `task ${id} not found` };
      return { ok: true, task_id: id, new_status: status, note: "status updated per user request in this conversation" };
    }
    case "get_registrations_by_status": {
      const rows = getDb().prepare(
        `SELECT rh.status, COUNT(DISTINCT rh.person_id) n FROM registration_history rh
         WHERE rh.effective_at = (SELECT MAX(effective_at) FROM registration_history rh2 WHERE rh2.registration_id = rh.registration_id)
         GROUP BY rh.status`
      ).all();
      return { latest_status_counts: rows };
    }
    case "run_sql": {
      // Read-only escape hatch for unfamiliar analytical questions.
      let sql = String(args.sql ?? "");
      if (!/^select/i.test(sql.trim())) return { error: "only SELECT statements allowed" };
      const forbidden = /insert|update|delete|drop|alter|create|attach|pragma|vacuum/i;
      if (forbidden.test(sql)) return { error: "write operations are not allowed" };
      try {
        const rows = getDb().prepare(sql).all().slice(0, 100);
        return { rows, row_count: rows.length, note: "max 100 rows returned" };
      } catch (e: any) {
        return { error: `SQL failed: ${e.message}` };
      }
    }
    default:
      return { error: `unknown tool ${name}` };
  }
}

const functionDeclarations: FunctionDeclaration[] = [
  {
    name: "get_funnel_summary",
    description: "Full 2025 funnel actuals (impressions→sessions→registrations→confirmed→attended), spend, CAC, conversion rates, plus the official targets. Use for any 'how are we doing / funnel / targets vs actuals' question.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_campaign_performance",
    description: "Per-campaign 2025 performance: spend, registrations, confirmed, attended, confirm rate, show-up rate, CAC, cost per attendee, planned budget, active flag. Use to compare campaigns, find underperformers, diagnose efficiency.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_daily_trend",
    description: "Last 21 days of daily spend, landing sessions, registrations and cumulative registrations. Use for trend/momentum/pacing questions.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_budget_pacing",
    description: "Approved budget, spend to date, planned budget across active campaigns, pacing percent.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_projection",
    description: "Live attendee projection (base + stretch) computed from current campaign budgets using observed channel rates with saturation. Use for 'will we hit target' / projection questions.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_targets",
    description: "All versioned official targets (people goal, registration goal, visitors goal, budget) with effective dates.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_tasks",
    description: "Current execution tasks with owner, status, priority, due date and bet tag.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "propose_task",
    description: "Propose a new task for the team. Does NOT create it — the user must confirm in the UI. Use when recommending an action to scale/change/stop something.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Short imperative title" },
        description: { type: Type.STRING, description: "What to do and why, grounded in data" },
        owner_name: { type: Type.STRING, description: "Team owner if known from campaign owners (e.g., Meera Iyer, Arjun Verma, Nisha Rao)" },
        priority: { type: Type.STRING, description: "low | medium | high" },
        due_date: { type: Type.STRING, description: "YYYY-MM-DD if determinable" },
        bet: { type: Type.STRING, description: "Strategic bet this belongs to, e.g. 'Bet 1: Reconfirmation'" },
      },
      required: ["title"],
    },
  },
  {
    name: "update_task_status",
    description: "Update a task's status (todo|in_progress|done) when the user explicitly asks in the conversation.",
    parameters: {
      type: Type.OBJECT,
      properties: { id: { type: Type.NUMBER }, status: { type: Type.STRING } },
      required: ["id", "status"],
    },
  },
  {
    name: "run_sql",
    description: "Read-only SELECT over the warehouse tables (people, registrations, registration_history, checkins, campaign_daily, campaigns, targets, interactions, tasks). ONLY for analytical questions the other tools cannot answer. Max 100 rows.",
    parameters: {
      type: Type.OBJECT,
      properties: { sql: { type: Type.STRING, description: "SQLite SELECT statement" } },
      required: ["sql"],
    },
  },
];

const SYSTEM_PROMPT = `You are the Growth Copilot for CampusFest Mumbai 2026 (Challenge A: Attendee Growth) embedded in the team's command center.

HARD RULES:
1. GROUNDING: Every metric you state must come from a tool call against the festival database. Never invent numbers, never use general knowledge for campaign metrics, costs, or funnel data.
2. HONESTY: If a question needs data the tools don't return, try run_sql once; if that fails or the metric isn't tracked, say clearly: "the data doesn't cover that" and explain what's missing. Distinguish observed data from assumptions/projections.
3. CALCULATION: When asked to compute (deltas, %, comparisons, projections), compute precisely from returned numbers and show the arithmetic briefly. QUOTE VALUES EXACTLY as the tools returned them — never round, approximate, or restate a number from memory. State the base of every percentage explicitly (e.g., "73.6% of registrations" vs "82.3% of confirmed").
4. DIAGNOSIS: When asked why something changed or what's underperforming, compare campaigns/stages with data (e.g., cost-per-attendee, show-up rate), identify the bottleneck stage, and separate evidence from speculation.
5. RECOMMENDATIONS: Recommend scale/change/stop actions with reasoning tied to data and the plan's thresholds. Propose_task when an action should become a trackable task — the user confirms in the UI.
6. STYLE: Concise, structured, numbers-first. Use INR. Note caveats (anonymous reach ≠ unique people; attended = admitted+verified).

CONTEXT: 2025 actuals (external people only, per dataset target semantics): 2,800 registrations, 2,500 confirmed, 2,050 attended, ₹274K spent (₹98/registration, ₹134/attendee; blended ₹134/attendee). Official revised targets: 3,200 registrations, 2,200 unique external visitors, ₹300K budget. 450 confirmed registrants did not attend (18% of confirmed). Strategy: 5 bets (Reconfirmation, Partnerships, Referral Loop, Creator Sprint, Day-of Capture) with scale/change/stop thresholds.`;

interface ChatMessage { role: "user" | "model"; text: string }

// Vercel serverless: Fluid compute allows long-running functions (Hobby up to 300s).
export const maxDuration = 120;
const WALL_CLOCK_BUDGET_MS = 110_000;

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  if (!API_KEYS.length) {
    return Response.json(
      { error: "AI copilot is not configured. Set GEMINI_API_KEY (or GEMINI_API_KEYS) in .env.local.", needsKey: true },
      { status: 503 }
    );
  }
  const { messages } = (await req.json()) as { messages: ChatMessage[] };
  if (!messages?.length) return Response.json({ error: "messages required" }, { status: 400 });

  // One client per key — each AI Studio project carries its own free-tier daily quota,
  // so keys rotate when one project's pool is exhausted (429).
  const clients = API_KEYS.map((k) => new GoogleGenAI({ apiKey: k, httpOptions: { apiVersion: "v1beta" } }));
  console.error(`[chat] keys=${API_KEYS.length} chain=[${MODEL_CHAIN.join(",")}]`);
  const contents: any[] = messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));

  let proposedTask: any = null;
  let lastOverloaded = false;
  try {
    for (let hop = 0; hop < 5; hop++) {
      // Hard wall-clock budget so the function never hits the platform timeout.
      if (Date.now() - startedAt > WALL_CLOCK_BUDGET_MS) {
        return Response.json({
          reply:
            "The model took too long to respond this time (temporary high demand on the AI provider). Please try again — everything else in the app is unaffected.",
          proposedTask,
        });
      }
      // Try each key × each model; fall through on transient errors (503/504) and
      // per-key quota exhaustion (429) — the next key gets a fresh daily pool.
      let response: any = null;
      const failures: string[] = [];
      outer:
      for (let ki = 0; ki < clients.length; ki++) {
        for (const model of MODEL_CHAIN) {
          // Deadline guard INSIDE the chain: need room for one more attempt
          // (bounded by the 25s per-request timeout) or bail gracefully.
          if (Date.now() - startedAt > WALL_CLOCK_BUDGET_MS - 26_000) break outer;
          try {
            response = await clients[ki].models.generateContent({
              model,
              contents,
              config: {
                systemInstruction: SYSTEM_PROMPT,
                tools: [{ functionDeclarations }],
                temperature: 0.2,
                httpOptions: { timeout: 25000 },
              },
            });
            break outer;
          } catch (e: any) {
            const m = String(e?.message ?? e);
            const codeMatch = m.match(/"code":\s*(\d+)/);
            failures.push(`${model}@k${ki + 1}:${codeMatch ? codeMatch[1] : "?"}`);
            const transient = ["503", "504", "429", "500", "UNAVAILABLE", "DEADLINE", "high demand", "overload", "rate limit", "RESOURCE_EXHAUSTED", "NOT_FOUND", "is not found", "not supported for generateContent"].some((k) => m.includes(k));
            if (transient) {
              lastOverloaded = true;
              continue; // try next model / next key
            }
            throw e;
          }
        }
      }
      if (!response) {
        console.error(`[chat] all models failed in ${Date.now() - startedAt}ms; failures=${JSON.stringify(failures)}`);
        return Response.json(
          { reply:
            "The AI models are responding slowly right now (temporary high demand on the provider). Everything else in the command center is unaffected — please try the question again in a few seconds."
            + (failures.length ? `\n\n(tried: ${failures.join(", ")})` : ""),
            proposedTask },
        );
      }

      const calls = response.functionCalls ?? [];
      if (!calls.length) {
        return Response.json({ reply: response.text ?? "", proposedTask });
      }
      // Echo the model's RAW parts (preserves thoughtSignature required by Gemini 3.x),
      // then append our functionResponse parts.
      const rawParts = response.candidates?.[0]?.content?.parts;
      contents.push({ role: "model", parts: rawParts?.length ? rawParts : calls.map((c: any) => ({ functionCall: { name: c.name, args: c.args } })) });
      const parts: any[] = [];
      calls.forEach((c: any, i: number) => {
        const result = toolResult(c.name!, c.args ?? {});
        if (c.name === "propose_task") proposedTask = result.proposed_task;
        const fr: any = { functionResponse: { name: c.name!, response: result } };
        const sig = (rawParts?.[i] as any)?.thoughtSignature;
        if (sig) fr.thoughtSignature = sig;
        parts.push(fr);
      });
      contents.push({ role: "user", parts });
    }
    return Response.json({ reply: "I ran multiple analysis steps but couldn't reach a final answer — please rephrase.", proposedTask });
  } catch (e: any) {
    console.error("chat error", e);
    const msg = String(e?.message ?? e);
    const overloaded = msg.includes("503") || msg.includes("overload") || msg.includes("UNAVAILABLE") || msg.includes("high demand");
    return Response.json(
      { error: overloaded ? "The AI model is temporarily overloaded — try again in a few seconds." : `AI error: ${msg}` },
      { status: overloaded ? 503 : 500 }
    );
  }
}
