"""Build the SQLite database for the Festival Growth Center from cleaned CSVs.

Implements the dataset's data rules:
- Deduplicate exact source IDs (import retries count once)
- Registration status = latest history version per registration (as-of queries supported)
- Only external people count toward goals
- Admitted + verified check-ins = actual attendees
"""
import pandas as pd
import sqlite3
import os

D = "analysis/data/"
DB = "festival-growth-center/data/campusfest.db"
os.makedirs(os.path.dirname(DB), exist_ok=True)
if os.path.exists(DB):
    os.remove(DB)

con = sqlite3.connect(DB)

# ---------- load + dedupe ----------
people = pd.read_csv(D + "people.csv", parse_dates=["first_seen_at"]).drop_duplicates(subset=["person_id"])
regs = pd.read_csv(D + "registrations.csv", parse_dates=["registered_at"]).drop_duplicates(subset=["registration_id"])
rhist = pd.read_csv(D + "registration_history.csv", parse_dates=["effective_at"]).drop_duplicates(subset=["history_id"])
checkins = pd.read_csv(D + "check-ins.csv", parse_dates=["occurred_at"]).drop_duplicates(subset=["event_id"])
daily = pd.read_csv(D + "daily_marketing.csv", parse_dates=["activity_date"]).drop_duplicates(subset=["activity_id"])
camp = pd.read_csv(D + "campaigns.csv", parse_dates=["created_at", "planned_start_at", "planned_end_at"]).drop_duplicates(subset=["campaign_id"])
targets = pd.read_csv(D + "targets.csv", parse_dates=["effective_at"])
inter = pd.read_csv(D + "interest_and_engagement.csv", parse_dates=["occurred_at"]).drop_duplicates(subset=["interaction_id"])

# ---------- tasks (new, for the management tool) ----------
con.executescript("""
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  owner_name TEXT DEFAULT '',
  status TEXT DEFAULT 'todo',          -- todo | in_progress | done
  priority TEXT DEFAULT 'medium',      -- low | medium | high
  due_date TEXT,
  bet TEXT DEFAULT '',                 -- which strategic bet this belongs to
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE campaigns (
  campaign_id TEXT PRIMARY KEY,
  campaign_name TEXT, channel TEXT, target_audience TEXT, objective TEXT,
  owner_name TEXT, created_at TEXT, planned_start_at TEXT, planned_end_at TEXT,
  owner_id TEXT,
  active INTEGER DEFAULT 1,            -- user-managed flag
  budget_inr REAL DEFAULT 0            -- user-editable planned budget
);
""")

for name, df in [("people", people), ("registrations", regs), ("registration_history", rhist),
                 ("checkins", checkins), ("campaign_daily", daily), ("campaigns_meta", camp),
                 ("targets", targets), ("interactions", inter)]:
    df.to_sql(name, con, if_exists="replace", index=False)

# campaigns table gets budget/active columns seeded from meta
camp["active"] = 1
camp["budget_inr"] = camp["campaign_id"].map({
    "C01": 78000, "C02": 40000, "C03": 27000, "C04": 62000,
    "C05": 45000, "C06": 18000, "C07": 30000})
camp.to_sql("campaigns", con, if_exists="replace", index=False)
con.execute("DROP TABLE campaigns_meta")

# seed tasks from the strategy (the 5 bets)
tasks = [
    ("Lock 100 partner colleges shortlist", "Expand from 38 to ~100 colleges in Mumbai region; prioritize high-density clusters.", "Meera Iyer", "in_progress", "high", "2026-03-01", "Bet 2: Partnerships"),
    ("Build reconfirmation WhatsApp cadence", "D-7 and D-1 nudges, calendar holds, one-tap confirm for ~3,000 confirmed registrants.", "Arjun Verma", "todo", "high", "2026-03-20", "Bet 1: Reconfirmation"),
    ("Design referral reward tiers", "Group-of-4 discounts + college leaderboards; cap payouts per college.", "Nisha Rao", "todo", "medium", "2026-03-15", "Bet 3: Referral Loop"),
    ("Shortlist 10 conversion-focused creators", "Campus takeovers inside partner colleges; tracked discount codes.", "Nisha Rao", "todo", "medium", "2026-03-05", "Bet 4: Creator Sprint"),
    ("Plan day-of QR checkpoints", "QR at partner college gates Apr 12-13; group arrival offers.", "Arjun Verma", "todo", "low", "2026-04-10", "Bet 5: Day-of Capture"),
    ("Cut Paid Social to retargeting-only", "Reduce ₹93K to ₹40K floor; warm audiences only. Reallocate to bets 1-3.", "Arjun Verma", "in_progress", "high", "2026-02-20", "Budget Reallocation"),
]
con.executemany("INSERT INTO tasks (title, description, owner_name, status, priority, due_date, bet) VALUES (?,?,?,?,?,?,?)",
                tasks)
con.commit()

# ---------- sanity ----------
cur = con.cursor()
for t in ["people", "registrations", "registration_history", "checkins", "campaign_daily", "targets", "interactions", "campaigns", "tasks"]:
    n = cur.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
    print(f"{t:22s} {n:>7,}")
ext = cur.execute("SELECT COUNT(DISTINCT person_id) FROM people WHERE person_type='external'").fetchone()[0]
att = cur.execute("SELECT COUNT(DISTINCT person_id) FROM checkins WHERE result='admitted' AND verification='verified'").fetchone()[0]
print(f"\nexternal people={ext:,}  attendees(admitted+verified)={att:,}  -> DB ready at {DB}")
con.close()
