"""Per-campaign performance recomputed with EXTERNAL people only (dataset target semantics)."""
import sqlite3
import pandas as pd

con = sqlite3.connect("festival-growth-center/data/campusfest.db")

camp = pd.read_sql("SELECT campaign_id, campaign_name, channel, owner_name FROM campaigns", con)
spend = pd.read_sql(
    "SELECT campaign_id, SUM(marketing_spend_inr) spend FROM campaign_daily GROUP BY campaign_id", con)
ext = pd.read_sql("SELECT person_id FROM people WHERE person_type='external'", con)
ext_ids = set(ext.person_id)

regs = pd.read_sql("SELECT registration_id, person_id, campaign_id FROM registrations", con)
rhist = pd.read_sql("SELECT registration_id, person_id, status, effective_at FROM registration_history", con)
ck = pd.read_sql("SELECT person_id, campaign_id, result, verification FROM checkins", con)

regs_ext = regs[regs.person_id.isin(ext_ids)]
latest = rhist.sort_values("effective_at").groupby("registration_id").tail(1)
conf = latest[latest.status == "confirmed"][["registration_id", "person_id"]]
conf = conf[conf.person_id.isin(ext_ids)].merge(regs_ext[["registration_id", "campaign_id"]], on="registration_id")
ck_ext = ck[ck.person_id.isin(ext_ids) & (ck.result == "admitted") & (ck.verification == "verified")]

r_by = regs_ext.groupby("campaign_id").person_id.nunique()
c_by = conf.groupby("campaign_id").person_id.nunique()
a_by = ck_ext.groupby("campaign_id").person_id.nunique()

df = camp.merge(spend, on="campaign_id", how="left").fillna({"spend": 0})
df["regs"] = df.campaign_id.map(r_by).fillna(0)
df["confirmed"] = df.campaign_id.map(c_by).fillna(0)
df["attended"] = df.campaign_id.map(a_by).fillna(0)
df["showup"] = (df.attended / df.regs * 100).round(1)
df["cac"] = (df.spend / df.regs.replace(0, pd.NA)).round(0)
df["rpa"] = (df.spend / df.attended.replace(0, pd.NA)).round(0)
print(df[["campaign_name", "spend", "regs", "confirmed", "attended", "showup", "cac", "rpa"]]
      .sort_values("spend", ascending=False).to_string(index=False))
print("\nTOTALS: regs", df.regs.sum(), "confirmed", df.confirmed.sum(),
      "attended", df.attended.sum(), "spend", df.spend.sum())
print("unattributed regs:", regs_ext.campaign_id.isna().sum())
print("walk-in first-touch (external):",
      pd.read_sql("SELECT COUNT(*) n FROM people WHERE person_type='external' AND first_touch_source='walk_in'", con).n[0])
df.to_csv("analysis/campaign_perf_external.csv", index=False)
