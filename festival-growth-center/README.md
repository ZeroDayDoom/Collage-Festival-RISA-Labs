# Festival Growth Center — CampusFest Mumbai 2026

Growth command center for **Challenge A: Attendee Growth** — analytics dashboard, campaign & task management, and an embedded AI growth analyst, all grounded in the provided CampusFest 2025 dataset.

## What's inside
1. **Dashboard** — full funnel (reach → sessions → registrations → confirmed → attended), targets vs actuals (versioned targets), campaign KPIs (CAC, ₹/attendee, show-up %), budget pacing, daily trend, live projection (base/stretch model from Slide 1)
2. **Campaign management** — edit campaign budgets/active flags; changes reflow into analytics instantly
3. **Task management** — owners, priorities, deadlines, bet tags; new tasks feed the execution view
4. **AI Growth Copilot** — Gemini function-calling over the actual SQLite data: answers metrics questions, diagnoses underperformers, recommends scale/change/stop, drafts tasks with user confirmation, and honestly says when the data can't answer

## Quick start
```bash
cd festival-growth-center
npm install
npm run dev          # http://localhost:3000
```
The SQLite database (`data/campusfest.db`) ships pre-seeded from the official dataset (deduplicated per the dataset rules). To rebuild: `python ../analysis/build_db.py`.

**AI Copilot (optional):** set `GEMINI_API_KEY` in `.env.local` (free from Google AI Studio). Without a key, every other feature works; the copilot shows a clear "not configured" state.

## Deployment (Vercel)
```bash
cd festival-growth-center
npx vercel                 # preview deploy (login required)
npx vercel env add GEMINI_API_KEY production
npx vercel --prod
```
**Serverless note:** Vercel's filesystem is read-only, so on cold start the shipped SQLite DB is copied to `/tmp` and used from there — all features work and writes persist per warm instance; the shipped file re-seeds any cold start. For a permanently writable multi-instance store, point `lib/db.ts` at Supabase Postgres (schema is portable). For evaluation, the local demo (above) is the primary working product with full durability; the Vercel link is a convenience preview.

## Data provenance & rules
- Source: `Attendee Dataset.xlsx` (official assignment data) — CampusFest 2025, synthetic, Jan 15–Apr 20 2025, IST
- Dedup: exact source IDs deduplicated (4 registration-history, 20 check-in, 2 daily rows)
- Status: latest `registration_history` version per registration (as-of logic; no future leakage)
- Attendance: `admitted` + `verified` check-ins only, distinct persons
- Goals: external persons only; anonymous metrics (impressions/reach/sessions/starts) never counted as unique people
- Targets are versioned (launch plan Jan 15 / revised plan Mar 15) and shown as-in-effect-over-time

## Key findings the product is built on
See `../analysis/FINDINGS.md` — campaign economics (₹81/attendee partnerships vs ₹337/attendee creators), the 450-confirmed-no-show leak, and the inverted spend/efficiency ratio.

## Growth model (Slide 1)
See `../analysis/growth_model.py` — bottom-up per-channel funnel from observed rates; Base 2,498 (+20%), Stretch 2,822 (+35%) on the same ₹3.0L budget. All assumptions labeled [Data] vs [Assumption].

## Strategy slides
`../slides/SLIDE_1.md`, `SLIDE_2.md` (RICE-ranked bets), `SLIDE_3.md` (thresholds & adaptation).

## Tools used
- Next.js 16 (App Router, TypeScript, Tailwind), Recharts, better-sqlite3 (local persistence — Supabase-swappable schema), Google Gemini (`@google/genai`) for the copilot
- Python (pandas) for data cleaning/analysis; the assignment's provided dataset, unmodified upstream

## Known limitations
- **AI provider quotas:** the free Gemini tier allows ~20 requests/model/day per API-key project. The copilot rotates across 7 models and supports multiple keys (`GEMINI_API_KEYS` comma-separated — each AI Studio project has its own daily pool), degrading gracefully with diagnostics if everything is exhausted. For heavy testing, add a second free key or enable pay-as-you-go billing (flash models cost fractions of a cent per question).
- Copilot requires a Gemini API key; without one it is disabled by design (no hardcoded answers)
- Simulated 2026 planning data (budgets, tasks) created by us — clearly separated from 2025 actuals
- Venue capacity (4,000/day) is an assumption, not dataset-sourced
- Attribution is first-touch by campaign; alternatives would change CAC, not the reallocation conclusion
