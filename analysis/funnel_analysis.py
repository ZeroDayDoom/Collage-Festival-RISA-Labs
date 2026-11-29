"""Core funnel + campaign economics analysis for CampusFest 2025 (Challenge A)."""
import pandas as pd

D = "analysis/data/"

people = pd.read_csv(D + "people.csv", parse_dates=["first_seen_at"])
regs = pd.read_csv(D + "registrations.csv", parse_dates=["registered_at"])
rhist = pd.read_csv(D + "registration_history.csv", parse_dates=["effective_at"])
checkins = pd.read_csv(D + "check-ins.csv", parse_dates=["occurred_at"])
daily = pd.read_csv(D + "daily_marketing.csv", parse_dates=["activity_date"])
camp = pd.read_csv(D + "campaigns.csv")
targets = pd.read_csv(D + "targets.csv", parse_dates=["effective_at"])
inter = pd.read_csv(D + "interest_and_engagement.csv", parse_dates=["occurred_at"])

print("=" * 70)
print("1. DATA HYGIENE")
print("=" * 70)
for name, df, key in [("people", people, "person_id"), ("registrations", regs, "registration_id"),
                      ("reg_history", rhist, "history_id"), ("checkins", checkins, "event_id"),
                      ("daily", daily, "activity_id"), ("interactions", inter, "interaction_id")]:
    dupes = df.duplicated(subset=[key]).sum()
    print(f"{name:15s} rows={len(df):6d}  unique {key}={df[key].nunique():6d}  exact-dupes={dupes}")

print(f"\npeople by type:\n{people['person_type'].value_counts().to_string()}")
ext = people[people.person_type == "external"]
print(f"distinct EXTERNAL people: {ext['person_id'].nunique()}")

print("\n" + "=" * 70)
print("2. REGISTRATION STATUS (latest version per registration_id)")
print("=" * 70)
rhist_sorted = rhist.sort_values(["registration_id", "effective_at"])
latest = rhist_sorted.groupby("registration_id").tail(1)
print(f"registrations with history: {latest['registration_id'].nunique()}")
print(latest["status"].value_counts().to_string())

print("\n" + "=" * 70)
print("3. CHECK-IN RESULTS (admitted + verified = actual attendees)")
print("=" * 70)
print(checkins["result"].value_counts().to_string())
print("\nverification:", checkins["verification"].value_counts().to_dict())
verified = checkins[(checkins.result == "admitted") & (checkins.verification == "verified")]
print(f"ADMITTED+VERIFIED distinct people (actual attendees): {verified['person_id'].nunique()}")

print("\n" + "=" * 70)
print("4. TOP-OF-FUNNEL (anonymous daily marketing totals)")
print("=" * 70)
tot = daily[["impressions", "clicks", "reported_reach", "landing_page_sessions", "registration_starts", "marketing_spend_inr"]].sum()
print(tot.to_string())

print("\n" + "=" * 70)
print("5. FULL FUNNEL (with caveats: reach not unique-people)")
print("=" * 70)
reg_starts_identified = inter[inter.event_type == "registration_start"]["person_id"].nunique()
print(f"Impressions (anon events):        {tot['impressions']:>8,.0f}")
print(f"Clicks (anon events):             {tot['clicks']:>8,.0f}")
print(f"Platform reach (anon, not uniq):  {tot['reported_reach']:>8,.0f}")
print(f"Landing sessions (anon):          {tot['landing_page_sessions']:>8,.0f}")
print(f"Registration starts (anon):       {tot['registration_starts']:>8,.0f}")
print(f"Identified people:                {ext['person_id'].nunique():>8,.0f}")
print(f"Identified registration starts:   {reg_starts_identified:>8,.0f}")
print(f"Registrations (distinct people):  {regs['person_id'].nunique():>8,.0f}")
confirmed_ids = set(latest[latest.status == 'confirmed']['person_id'])
print(f"Confirmed (latest status):        {len(confirmed_ids):>8,.0f}")
att = verified['person_id'].nunique()
print(f"ATTENDED (admitted+verified):     {att:>8,.0f}")

print("\n" + "=" * 70)
print("6. CAMPAIGN ECONOMICS")
print("=" * 70)
spend = daily.groupby(["campaign_id", "campaign_name"]).agg(
    spend=("marketing_spend_inr", "sum"),
    impressions=("impressions", "sum"), clicks=("clicks", "sum"),
    reach=("reported_reach", "sum"), sessions=("landing_page_sessions", "sum"),
    starts=("registration_starts", "sum")).reset_index()
reg_by_camp = regs.groupby(["campaign_id", "campaign_name"])["person_id"].nunique().reset_index(name="registrations")
reg_by_camp = pd.concat([reg_by_camp, pd.DataFrame([{"campaign_id": "NONE", "campaign_name": "(unattributed)", "registrations": regs['campaign_id'].isna().sum()}])])
conf = latest[latest.status == "confirmed"][["registration_id", "person_id"]] \
    .merge(regs[["registration_id", "campaign_id"]], on="registration_id", how="left")
conf_by_camp = conf.groupby("campaign_id")["person_id"].nunique().reset_index(name="confirmed")
att_by_camp = verified.groupby("campaign_id")["person_id"].nunique().reset_index(name="attended")

camp_perf = spend.merge(reg_by_camp.drop(columns="campaign_name"), on="campaign_id", how="left") \
                 .merge(conf_by_camp, on="campaign_id", how="left") \
                 .merge(att_by_camp, on="campaign_id", how="left").fillna(0)
camp_perf["reg_rate_from_sessions%"] = (camp_perf.registrations / camp_perf.sessions * 100).round(1)
camp_perf["confirm_rate%"] = (camp_perf.confirmed / camp_perf.registrations * 100).round(1)
camp_perf["showup_rate%"] = (camp_perf.attended / camp_perf.registrations * 100).round(1)
camp_perf["CAC_inr"] = (camp_perf.spend / camp_perf.registrations.replace(0, pd.NA)).round(0)
camp_perf["cost_per_attendee"] = (camp_perf.spend / camp_perf.attended.replace(0, pd.NA)).round(0)
camp_perf["click_rate%"] = (camp_perf.clicks / camp_perf.impressions.replace(0, pd.NA) * 100).round(2)
print(camp_perf.to_string(index=False))

print("\n" + "=" * 70)
print("7. TARGETS vs ACTUALS")
print("=" * 70)
print(targets.to_string(index=False))
print(f"\nActuals: external people={ext['person_id'].nunique()}, registrations={regs['person_id'].nunique()}, attended={att}")

print("\n" + "=" * 70)
print("8. TIMELINE / PATTERN")
print("=" * 70)
regs["reg_date"] = regs.registered_at.dt.date
wk = regs.groupby(pd.Grouper(key="registered_at", freq="W"))["person_id"].nunique()
print("Registrations per week:")
print(wk.to_string())
print("\nCheck-ins by day:")
print(verified.groupby(verified.occurred_at.dt.date)["person_id"].nunique().to_string())
print("\nFirst-touch source distribution (external):")
print(ext["first_touch_source"].value_counts().to_string())
