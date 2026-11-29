# CampusFest 2025 — Data Findings (Challenge A: Attendee Growth)

> **SEMANTIC CORRECTION (final numbers):** The dataset's targets count **external people only** ("registration_goal = distinct external people with a registration"; "unique_external_visitors_goal = distinct verified external event visitors"). All funnel figures below are external-only: **2,800 registrations (not 2,840 — 40 internal people excluded), 2,500 confirmed, 2,050 attended (2,090 incl. internal/staff/test)**. Internal: 40 registered, 40 confirmed, 20 attended; staff: 10 attended; test: 10 attended. Campaign tables show only Organic Search shifted (the internal people sat there: 250 regs / 195 attended / 78.0% show-up / ₹72 per attendee).

> All numbers computed from `Attendee Dataset.xlsx` after deduplication (4 dup reg_history, 20 dup check-ins, 2 dup daily rows removed).

## 1. The actual funnel (Jan 15 – Apr 20, 2025)

| Stage | Value | Conversion |
|---|---|---|
| Impressions (anon events) | 1,032,918 | — |
| Clicks (anon) | 32,188 | 3.1% CTR |
| Platform reach (anon, NOT unique people) | 668,711 | — |
| Landing sessions (anon) | 24,736 | — |
| Registration starts (anon) | 5,574 | — |
| Identified external people | 3,625 | — |
| Registrations (distinct external people) | 2,800 | 77.2% of identified people |
| Confirmed (latest status) | 2,500 | 89.3% of registrations |
| Cancelled / Waitlisted / Still interested | 183 / 88 / 29 | |
| **Attended (admitted + verified, external)** | **2,050** | **73.2% of registrations; 82.0% of confirmed** |

- Total spend: **₹274,000** → blended CAC **₹98/registration**, **₹134/attendee**
- Day split: 1,470 (Apr 12) + 1,345 (Apr 13) check-in rows; people can attend both days → 2,050 unique external attendees
- Walk-ins: 125 external people (3.4% of external)

## 2. Targets vs Actuals (revised plan, effective Mar 15)

| Metric | Revised target | Actual | Result |
|---|---|---|---|
| Identified external people | 3,600 | 3,625 | ✅ +0.7% |
| Registrations (external) | 3,200 | 2,800 | ❌ −12.5% |
| Unique external visitors (attended) | 2,200 | 2,050 | ❌ −6.8% |
| Marketing budget | ₹300,000 | ₹274,000 spent | 91.3% used |

## 3. Campaign economics (the core strategic story)

| Campaign | Spend | Regs | Confirmed | Attended | Confirm % | Show-up % | CAC | ₹/Attendee |
|---|---|---|---|---|---|---|---|---|
| College Partnerships (C04) | ₹31,000 | 450 | 420 | 385 | 93.3% | **85.6%** | ₹69 | **₹81** |
| Student Referrals (C05) | ₹19,000 | 350 | 320 | 275 | 91.4% | 78.6% | **₹54** | ₹69 |
| Organic Search (C06) | ₹14,000 | 250 | 225 | 195 | 90.0% | 78.0% | ₹56 | ₹72 |
| Community Groups (C07) | ₹16,000 | 200 | 185 | 165 | 92.5% | 82.5% | ₹80 | ₹97 |
| Campus Ambassadors (C01) | ₹42,000 | 520 | 480 | 390 | 92.3% | 75.0% | ₹81 | ₹108 |
| Paid Social (C02) | ₹93,000 | 680 | 580 | 340 | 85.3% | **50.0%** | ₹137 | ₹274 |
| Creator Partners (C03) | ₹59,000 | 350 | 290 | 175 | 82.9% | **50.0%** | ₹169 | ₹337 |

**Key insights:**
1. **Efficiency is inverted vs spend**: Paid Social + Creator Partners consume ₹152K (55% of budget) and deliver 515 attendees (24.6%) at ~₹295/attendee. The four best channels spend ₹80K and deliver 1,040 attendees (49.8%) at ~₹77/attendee.
2. **Confirm rate predicts show-up**: campaigns built on trust/peer signals (partnerships, referrals, community) show up 79–86%; paid channels only 50%.
3. **The confirmed→attended leak is the single biggest unlock**: 450 confirmed no-shows (17.7% of confirmed). A reconfirmation/reminder motion directly attacks this.
4. **Volume leader ≠ value leader**: Campus Ambassadors is the biggest registration source (520) with mid efficiency — scale it, don't starve it.
5. Registrations accelerate late March (356/wk peak) — last 3 weeks = 38% of all registrations; surge capacity matters.

## 4. Data handling rules (must be encoded in the product)
- Dedupe exact IDs (done in analysis; must also be done in app data layer)
- Registration status = **latest history version** per registration as of any date (no leakage)
- Anonymous metrics (impressions/reach/sessions/starts) are NOT unique people
- Only external people count toward goals (exclude internal/staff/test)
- Admitted + verified check-ins = actual attendees
- Targets are versioned: launch plan (Jan 15) vs revised plan (Mar 15) — dashboard must show target-in-effect-over-time

## 5. Slide 1 model implications (Challenge A)
- **Base case**: replicate efficiency mix → same ₹300K budget yields ~2,457 attendees (+20%)
- **Stretch**: reallocate ₹60–80K from paid to partnerships/referrals + reconfirmation motion (recover 30–40% of the 450 no-shows) + referral loop → ~2,765 attendees (+35%, beats the 2,200 visitor target by 26%)
- Capacity question: 2,050 attended across 2 days; venue capacity must be stated as an assumption
- Exact channel-level model outputs: `model_base.csv`, `model_stretch.csv`; external-only campaign table: `campaign_perf_external.csv`
