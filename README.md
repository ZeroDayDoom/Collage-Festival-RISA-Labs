# Festival Growth Center — RISA Labs Growth APM Assignment

**Ankit Rewar (23B2176)** · Challenge A: Attendee Growth · CampusFest Mumbai 2026

A complete growth submission: a 3-slide evidence-backed strategy, a working analytics + execution product with an embedded AI growth analyst, and the full reasoning trail between them.

![Dashboard preview](docs/dashboard-preview.png)

---

## 📦 What's in this repo

| Path | What it is |
|---|---|
| `Ankit_Rewar_23B2176_Growth_Strategy.pdf` | **The 3-slide strategy deck** (submission requirement) |
| `Ankit_Rewar_23B2176_Growth_Strategy_with_story.pdf` | Same deck + a 4th appendix page: the story of how our own AI copilot caught a bug in my dashboard |
| `slides/` | Editable HTML sources for every slide + `merge_slides.py` to regenerate the PDFs |
| `festival-growth-center/` | **The working product** — Next.js 16 app: dashboard, campaign & task management, AI copilot (`festival-growth-center/README.md` has setup + architecture) |
| `analysis/` | Data pipeline + models: extraction, cleaning, funnel & campaign economics, the growth model, SQLite builder, `FINDINGS.md` (every number, labeled [D]ata / [R]esearched / [A]ssumption) |
| `DEMO_SCRIPT.md` | The complete demo workflow with exact copilot questions and expected answers |
| `Datasets-*.zip`, `Datasets_extracted/`, assignment PDF | The official provided data + task statement (unmodified) |

## 🚀 Quick start (2 minutes)

```bash
cd festival-growth-center
npm install
npm run dev        # → http://localhost:3000
```

The SQLite database ships pre-seeded from the official dataset. Optional AI copilot: put a free Gemini API key in `festival-growth-center/.env.local` as `GEMINI_API_KEY=...`.

**Live deployment:** https://festival-growth-center-zeta.vercel.app

## 📊 The strategy in one paragraph

2025 actuals (external people, per the dataset's target semantics): 1.03M impressions → 24.7K sessions → **2,800 registrations → 2,500 confirmed → 2,050 attended** on ₹274K (₹134/attendee) — missing the official 2,200-visitor target by 6.8%. The money was inverted: Paid Social + Creators burned 55% of budget for 25% of attendees at ₹274–337/attendee with 50% show-up, while Partnerships delivered attendees at ₹81 with 85.6% show-up, and 450 confirmed registrants (18%) never showed up. The plan: reallocate to trust channels, attack the no-show leak with a reconfirmation engine, and compound referrals — **Base 2,457 / Stretch 2,765 attendees on the same budget**, with pre-committed scale/change/stop thresholds per bet.

## 🤖 Why the copilot is built this way

It answers **only** from database tool calls (10 tools + a read-only SQL escape hatch), proposes tasks with user confirmation, admits when the data can't answer, and quotes numbers exactly as returned. It proved its worth during the build: it caught that my own dashboard counted 40 internal test users toward external-people goals — the full story is page 4 of the `_with_story` PDF. Grounded over agreeable, always.

## 🧱 Stack

Next.js 16 (App Router, TypeScript, Tailwind) · better-sqlite3 (schema mirrors the dataset tables) · Recharts · Google Gemini 3.x via `@google/genai` (function calling + model-fallback chain) · Vercel · Python/pandas for data prep.

## ✅ Evaluation-criteria mapping

| Criterion | Where |
|---|---|
| Ambition & quantitative reasoning (20%) | Slide 1 + `analysis/growth_model.py` + `FINDINGS.md` |
| Creative ideas, prioritization, tradeoffs (20%) | Slide 2 (RICE) |
| Experimentation & adaptability (15%) | Slide 3 (thresholds) |
| Dashboard & management functionality (20%) | `festival-growth-center` — persistence verified, changes re-project live |
| AI chatbot utility (20%) | Copilot: grounded, diagnosing, recommending, executing with confirmation, honest about gaps |
| Ownership & communication (5%) | This README, `DEMO_SCRIPT.md`, provenance labels everywhere |
