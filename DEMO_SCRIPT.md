# 🎬 Demo Script — Festival Growth Center

The assignment requires demonstrating **one complete workflow** where the chatbot answers follow-ups and admits when data can't support an answer. Rehearse this exact flow — it hits every scoring criterion (diagnosis → recommendation → execution → persistence → honesty).

## Pre-demo checklist (2 min)
- [ ] `cd festival-growth-center && npm run dev` → open http://localhost:3000
- [ ] `.env.local` contains `GEMINI_API_KEY=...` (copilot enabled)
- [ ] Dashboard loads with numbers (2,050 attended · 2,800 registrations · ₹274K spend)
- [ ] Execution Board shows 6 seeded tasks

---

## The complete workflow (5–7 min)

### Act 1 — Measure (Dashboard)
> "This is our command center. Everything is computed from the provided CampusFest 2025 dataset — deduplicated, version-aware, no future leakage."

**Point at:** the 9-stage funnel → "2,050 verified external attendees vs the official 2,200 target — we missed by 150. Here's why, and here's the fix."

**Point at:** campaign efficiency table → "Notice the inversion: our two most expensive channels per attendee are red, the cheapest are green."

### Act 2 — Diagnose (Copilot)
Open the ✨ Copilot and ask, exactly:

1. **"Which campaigns are underperforming and why?"**
   Expected: cites Paid Social (₹274/attendee, 50% show-up) and Creators (₹337, 50%) from the DB — not generic knowledge.

2. **Follow-up (shows multi-turn grounding): "What's driving the show-up gap between them and College Partnerships?"**
   Expected: confirm-rate and show-up comparison with actual percentages; identifies the trust-channel effect.

3. **Follow-up: "So what should we do with the next ₹20,000 of budget?"**
   Expected: recommendation tied to data (scale Partnerships/Referrals, cut broad paid), plus a **proposed task card**.

### Act 3 — Execute (the insight → action loop) ⭐
4. On the proposed task card, click **"Approve & create task"**.
5. Navigate to **Execution Board** → the new task is there with owner/priority/bet tag.
   > "The copilot can't silently mutate our plan — I confirm, then it becomes trackable work. That's the insight-to-action loop the brief asks for."

### Act 4 — Live data change (persistence + re-projection) ⭐
6. Go to **Campaigns**, cut **Paid Social** budget from ₹40,000 to ₹20,000, raise **College Partnerships** by ₹20,000. (Click out of the field to save.)
7. Return to **Dashboard** → base/stretch projection tiles moved.
   > "Every change persists to the database and re-drives the analytics immediately — try changing anything; the model recomputes from observed conversion rates."

### Act 5 — Honesty under pressure ⭐ (they WILL test this)
8. Ask the copilot something the data can't answer, e.g.:
   - **"What's our Instagram follower count?"** → it should try the DB, fail, and say the data doesn't cover it.
   - **"How many tickets did we sell through BookMyShow?"** → same.
   > "It distinguishes evidence from assumption — if it's not in our data, it says so instead of inventing an answer."

9. Ask a calculation question to show reliable math:
   - **"If we recover 35% of the 450 confirmed no-shows, what's our new attendance and are we above the 2,200 target?"**
   Expected: 2,050 + 157.5 ≈ 2,208 → "yes, above target by ~8 — razor-thin, which is exactly why the reconfirmation bet is ranked #1."

---

## Likely evaluator tests & our answers
| They might… | We respond |
|---|---|
| Change a campaign's budget mid-test | Projection + pacing re-compute instantly (Act 4) |
| Ask an unfamiliar metric ("cost per confirmed registrant?") | Copilot computes from raw fields via SQL tool, shows arithmetic |
| Ask for data we don't track | Honest "the data doesn't cover that" (Act 5) |
| Ask why numbers differ from a naive count | Dataset rules: dedup by stable IDs, latest history version, admitted+verified only, external people only |
| Reload the page / restart server | Everything persists — SQLite is the source of truth, not component state |

## One-line summaries of the architecture (if asked)
- **Stack:** Next.js 16 App Router + TypeScript + Tailwind, better-sqlite3 (schema mirrors the dataset tables), Recharts, Gemini 3.x via `@google/genai` with function calling (10 tools) + read-only SQL escape hatch + model-fallback chain.
- **Grounding:** the copilot has no hardcoded answers — every number comes from tool calls against the same DB the dashboard renders from.
- **Data hygiene:** exact-ID dedup, latest-version-as-of-date status resolution, anonymous-vs-identified separation, versioned targets.
