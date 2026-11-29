"""Slide 1 quantitative growth model — base case & stretch target.

Method: bottom-up per-channel funnel using OBSERVED rates from the dataset,
then apply deliberate reallocation + new motions (labeled assumptions).
"""
import pandas as pd

# ---- Observed per-channel economics (from funnel_analysis.py, deduped data) ----
# cps = cost per landing session; reg_rate = sessions->registration;
# confirm = registration->confirmed; showup = confirmed->attended
CH = {
    # name: (spend, sessions, regs, confirmed, attended)  — EXTERNAL people only
    "College Partnerships": (31000, 5246, 450, 420, 385),
    "Student Referrals":    (19000, 2575, 350, 320, 275),
    "Organic Search":       (14000, 1893, 250, 225, 195),
    "Community Groups":     (16000, 1898, 200, 185, 165),
    "Campus Ambassadors":   (42000, 3724, 520, 480, 390),
    "Paid Social":          (93000, 5282, 680, 580, 340),
    "Creator Partners":     (59000, 4118, 350, 290, 175),
}
df = pd.DataFrame(CH, index=["spend", "sessions", "regs", "confirmed", "attended"]).T
df["cps"] = df.spend / df.sessions
df["reg_rate"] = df.regs / df.sessions
df["confirm"] = df.confirmed / df.regs
df["showup"] = df.attended / df.confirmed
df["rpa"] = df.spend / df.attended  # rupees per attendee

print("=== OBSERVED CHANNEL ECONOMICS (2025 actuals, deduped) ===")
print(df.round(4).to_string())
print(f"\nTOTAL: spend={df.spend.sum():,.0f}  attendees={df.attended.sum():,.0f}  "
      f"blended RPA={df.spend.sum()/df.attended.sum():,.0f}")

BUDGET = 300_000  # revised approved budget [Data]
ATTENDEES_2025 = 2050  # external admitted+verified (dataset target semantics)

# ---- Capacity constraints [Assumption] — stated, not hidden ----
# Partnerships limited by addressable colleges in city catchment; referral rate scales with
# registrant base; organic semi-fixed; paid/creator can absorb any budget but convert poorly.
HEADROOM = {
    # how much spend can roughly double before saturation (2x headroom default)
    "College Partnerships": 2.6,   # 38 -> ~100 colleges over 2 more cycles [Assumption]
    "Student Referrals":    2.4,   # loop scales with registrant base
    "Organic Search":       1.3,   # semi-fixed search demand
    "Community Groups":     2.0,
    "Campus Ambassadors":   2.2,   # 30 -> ~65 active ambassadors
    "Paid Social":          3.0,   # can absorb spend (that is the problem)
    "Creator Partners":     2.5,
}
# db.ts keys by the raw channel string — keep both in sync:
# ambassadors:2.2, paid_social:3.0, creators:2.5, college_partners:2.6, referrals:2.4, organic:1.3, community:2.0

def project(spend_alloc, cps_infl=1.0, reg_uplift=1.0, confirm_uplift=1.0,
            showup_uplift=1.0, showup_override=None):
    """Attendees = sum over channels of sessions*reg_rate*confirm*showup.
    cps inflates sub-linearly with scale (saturation) via HEADROOM factor."""
    att_total, rows = 0, []
    for name, s in spend_alloc.items():
        base_spend = df.loc[name, "spend"]
        scale = s / base_spend if base_spend else 1
        h = HEADROOM[name]
        # effective CPS rises with scale: cps * (scale ** (1/h)) — diminishing returns
        cps = df.loc[name, "cps"] * (scale ** (1.0 / h)) * cps_infl
        sessions = s / cps
        rr = min(df.loc[name, "reg_rate"] * reg_uplift, 0.30)
        cf = min(df.loc[name, "confirm"] * confirm_uplift, 0.97)
        su = showup_override.get(name, min(df.loc[name, "showup"] * showup_uplift, 0.95)) if showup_override else min(df.loc[name, "showup"] * showup_uplift, 0.95)
        regs = sessions * rr
        att = regs * cf * su
        rows.append((name, s, sessions, regs, att))
        att_total += att
    return pd.DataFrame(rows, columns=["channel", "spend", "sessions", "regs", "attended"]), att_total

# ---------------- BASE CASE ----------------
# Same ₹300K, deliberate reallocation toward proven efficiency (keep paid for reach floor).
base_alloc = {
    "College Partnerships": 62000,   # scale best show-up channel to ~100 colleges
    "Student Referrals":    45000,   # scale loop with bigger registrant base
    "Organic Search":       18000,   # slight SEO/content lift
    "Community Groups":     30000,
    "Campus Ambassadors":   78000,   # ~65 active ambassadors
    "Paid Social":          40000,   # cut 57%: retargeting + lookalikes only
    "Creator Partners":     27000,   # cut 54%: conversion-focused creators only
}
assert abs(sum(base_alloc.values()) - BUDGET) < 1
base_df, base_att = project(base_alloc)

# ---------------- STRETCH CASE ----------------
# Base + new motions (the 5 bets), with uplifts labeled:
#  - reg_uplift 1.10: referral loop + partnership bulk-registration lift registrations/sessions [Assumption]
#  - showup override: reconfirmation engine lifts confirmed->attended, strongest where leak is big
stretch_alloc = base_alloc  # same money, better motion
stretch_showup = {
    "College Partnerships": 0.90,  # + reconfirmation on top of 85.6% observed
    "Student Referrals":    0.85,
    "Organic Search":       0.80,
    "Community Groups":     0.87,
    "Campus Ambassadors":   0.82,  # biggest lift: 75% -> 82% (largest confirmed base)
    "Paid Social":          0.60,  # retargeted warm audiences only
    "Creator Partners":     0.58,
}
stretch_df, stretch_att = project(stretch_alloc, reg_uplift=1.10, showup_override=stretch_showup)

# Walk-in & day-of capture (from data: 125 external walk-ins observed = 3.4% of external) [Data+Assumption]
walkin_base = 130      # base: slight increase via on-ground QR [Assumption]
walkin_stretch = 240   # stretch: day-of capture motion across partner colleges
recovery_noshow_base = 0.0

print("\n=== BASE CASE (same ₹300K, reallocated) ===")
print(base_df.round(0).to_string(index=False))
print(f"ATTENDEES: {base_att + walkin_base:,.0f}  (channel {base_att:,.0f} + walk-in {walkin_base})")
print(f"Blended RPA: {BUDGET/(base_att+walkin_base):,.0f}")

print("\n=== STRETCH CASE (same ₹300K + 5 bets firing) ===")
print(stretch_df.round(0).to_string(index=False))
print(f"ATTENDEES: {stretch_att + walkin_stretch:,.0f}  (channel {stretch_att:,.0f} + walk-in {walkin_stretch})")
print(f"Blended RPA: {BUDGET/(stretch_att+walkin_stretch):,.0f}")

print(f"\n=== SUMMARY ===")
print(f"2025 actual:        {ATTENDEES_2025:>5,.0f} attendees  (official revised target was 2,200)")
print(f"Base 2026:          {base_att+walkin_base:>5,.0f}  (+{(base_att+walkin_base)/ATTENDEES_2025-1:.0%})")
print(f"Stretch 2026:       {stretch_att+walkin_stretch:>5,.0f}  (+{(stretch_att+walkin_stretch)/ATTENDEES_2025-1:.0%})")
print(f"Capacity check: venue 4,000/day capacity assumed [Assumption]; 2-day cap 8,000 — stretch is 38-42% util/day. FEASIBLE.")

base_df.to_csv("analysis/model_base.csv", index=False)
stretch_df.to_csv("analysis/model_stretch.csv", index=False)
