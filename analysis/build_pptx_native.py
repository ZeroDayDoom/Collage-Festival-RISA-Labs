"""Build fully EDITABLE native PPTX decks (text boxes, tables, shapes — no images).

Design system mirrors the HTML slides:
- Indigo #4F46E5 accents, ink #0F172A, body #1E293B, panels #F8FAFC, borders #E2E8F0
- Green #059669 / red #DC2626 semantics, dark table headers #1E293B, highlight #EEF2FF
- 16:9 (13.333 x 7.5 in), Segoe UI
"""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn

# ---------- palette ----------
INK = "0F172A"; BODY = "1E293B"; MUTE = "64748B"; FAINT = "94A3B8"
INDIGO = "4F46E5"; INDIGO_D = "4338CA"
GREEN = "059669"; RED = "DC2626"; AMBER = "B45309"
PANEL = "F8FAFC"; LINE = "E2E8F0"; TINT = "EEF2FF"; TINT_LN = "C7D2FE"
GREEN_T = "ECFDF5"; GREEN_L = "A7F3D0"; RED_T = "FEF2F2"; RED_L = "FECACA"
HEAD = "1E293B"; HL = "EEF2FF"
G1 = "4F46E5"; G2 = "7C3AED"

FONT = "Segoe UI"

def rgb(h): return RGBColor.from_string(h)

def _noshadow(shape):
    shape.shadow.inherit = False
    return shape

def card(slide, x, y, w, h, fill=PANEL, line=LINE, radius=0.055):
    sp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    _noshadow(sp)
    try: sp.adjustments[0] = radius
    except Exception: pass
    if fill is None:
        sp.fill.background()
    else:
        sp.fill.solid(); sp.fill.fore_color.rgb = rgb(fill)
    if line is None:
        sp.line.fill.background()
    else:
        sp.line.color.rgb = rgb(line); sp.line.width = Pt(1)
    return sp

def gradient_card(slide, x, y, w, h, c1=G1, c2=G2, radius=0.09):
    sp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    _noshadow(sp)
    try: sp.adjustments[0] = radius
    except Exception: pass
    f = sp.fill; f.gradient()
    f.gradient_stops[0].color.rgb = rgb(c1)
    f.gradient_stops[1].color.rgb = rgb(c2)
    try: f.gradient_angle = 15.0
    except Exception: pass
    sp.line.fill.background()
    return sp

def rect(slide, x, y, w, h, fill=INDIGO):
    sp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    _noshadow(sp)
    sp.fill.solid(); sp.fill.fore_color.rgb = rgb(fill)
    sp.line.fill.background()
    return sp

def tb(slide, x, y, w, h, anchor=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    return tf

def para(tf, runs, size=11, color=BODY, bold=False, italic=False, space_after=4,
         space_before=0, align=PP_ALIGN.LEFT, line=1.06, first=False):
    """runs: str OR list of (text, dict) tuples with per-run overrides."""
    p = tf.paragraphs[0] if (first and not tf.paragraphs[0].runs) else tf.add_paragraph()
    p.alignment = align
    p.space_after = Pt(space_after); p.space_before = Pt(space_before)
    p.line_spacing = line
    if isinstance(runs, str):
        runs = [(runs, {})]
    for text, ov in runs:
        r = p.add_run(); r.text = text
        r.font.name = FONT
        r.font.size = Pt(ov.get("size", size))
        r.font.bold = ov.get("bold", bold)
        r.font.italic = ov.get("italic", italic)
        r.font.color.rgb = rgb(ov.get("color", color))
        if ov.get("strike"):
            r._r.get_or_add_rPr().set("strike", "sngStrike")
    return p

def header(slide, kicker, title_lines, title_size=25):
    para(tb(slide, 0.55, 0.30, 9.9, 0.3), kicker, size=10.5, color=INDIGO, bold=True, first=True, space_after=0)
    tf = tb(slide, 0.55, 0.58, 9.75, 0.95)
    para(tf, title_lines, size=title_size, color=INK, bold=True, first=True, space_after=0, line=1.02)
    at = tb(slide, 10.35, 0.34, 2.43, 0.85)
    para(at, "Ankit Rewar (23B2176)", size=14, color=INK, bold=True, align=PP_ALIGN.RIGHT, first=True, space_after=1)
    para(at, "Growth APM Assignment", size=11, color=MUTE, align=PP_ALIGN.RIGHT, space_after=0)
    rect(slide, 0.55, 1.47, 12.23, 0.045, fill=INDIGO)

def footer(slide, text):
    para(tb(slide, 0.55, 7.13, 12.23, 0.3), text, size=9.5, color=MUTE, first=True, space_after=0)

def set_cell(c, runs, size=10, color=BODY, bold=False, fill=None, align=PP_ALIGN.LEFT,
             anchor=MSO_ANCHOR.MIDDLE, italic=False, ml=0.07, first=True):
    if fill:
        c.fill.solid(); c.fill.fore_color.rgb = rgb(fill)
    else:
        c.fill.solid(); c.fill.fore_color.rgb = rgb("FFFFFF")
    c.vertical_anchor = anchor
    c.margin_left = Inches(ml); c.margin_right = Inches(0.05)
    c.margin_top = Inches(0.03); c.margin_bottom = Inches(0.03)
    tf = c.text_frame
    tf.word_wrap = True
    para(tf, runs, size=size, color=color, bold=bold, align=align, first=first, space_after=0, line=1.04, italic=italic)

def make_table(slide, x, y, w, rows, cols, col_widths, header_h, row_h):
    gfx = slide.shapes.add_table(rows, cols, Inches(x), Inches(y), Inches(w), Inches(header_h + row_h * (rows - 1)))
    t = gfx.table
    t.first_row = False
    t.horz_banding = False
    for i, cw in enumerate(col_widths):
        t.columns[i].width = Inches(cw)
    t.rows[0].height = Inches(header_h)
    for i in range(1, rows):
        t.rows[i].height = Inches(row_h)
    return t

def head_row(t, labels, size=9.5):
    for j, lab in enumerate(labels):
        set_cell(t.cell(0, j), lab, size=size, color="FFFFFF", bold=True, fill=HEAD)

# =====================================================================
# SLIDE 1
# =====================================================================
def slide1(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    header(s, "CAMPUSFEST MUMBAI 2026 · CHALLENGE A — ATTENDEE GROWTH",
           "Slide 1 · How High Can You Aim? — 2,765 attendees on the same budget", title_size=24)

    # target box (gradient)
    gradient_card(s, 0.55, 1.62, 4.62, 1.58)
    tf = s.shapes[-1].text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.18); tf.margin_right = Inches(0.15)
    tf.margin_top = Inches(0.12); tf.margin_bottom = Inches(0.1)
    para(tf, "THE TARGET", size=10, color="E0E7FF", bold=True, first=True, space_after=2)
    para(tf, "Base 2,457 · Stretch 2,765", size=25, color="FFFFFF", bold=True, space_after=3, line=1.0)
    para(tf, [("+20% / +35% vs 2025's 2,050 verified external attendees — on the SAME ₹3.0L budget. "
              "Official target was 2,200: beaten in both cases. Venue 4,000/day [A] → stretch ≈ 38% daily utilisation.", {})],
         size=9.5, color="EDE9FE", space_after=0, line=1.12)

    # city card
    card(s, 0.55, 3.36, 4.62, 1.38)
    tf = tb(s, 0.72, 3.48, 4.3, 1.2)
    para(tf, "City: Mumbai", size=12.5, color=INDIGO, bold=True, first=True, space_after=3)
    para(tf, [("India's densest college cluster (40+ degree colleges within 15 km), a 7.5M-daily local-train "
               "network for reach mechanics, and the deepest creator ecosystem — ambassador & campus-tie-in "
               "plays are proven here. ", {}), ("[R]", {"bold": True, "color": INDIGO})],
         size=10.5, color=BODY, space_after=0, line=1.16)

    # funnel card
    card(s, 0.55, 4.9, 4.62, 2.12)
    para(tb(s, 0.72, 5.0, 4.3, 0.28), "Funnel model (bottom-up from our own data)", size=11.5, color=INDIGO, bold=True, first=True, space_after=0)
    t = make_table(s, 0.72, 5.34, 4.28, 4, 7, [0.82, 0.62, 0.5, 0.6, 0.62, 0.6, 0.52], 0.28, 0.42)
    head_row(t, ["", "Sessions", "Regs", "Conf.", "Attend.", "Walk-in", "Total"], size=8.5)
    rows = [
        ("2025 actual", "24,736", "2,800", "2,500", "1,925", "125", "2,050", False),
        ("Base 2026", "27,606", "3,142", "2,849", "2,327", "130", "2,457", True),
        ("Stretch 2026", "27,606", "3,456", "3,134", "2,525", "240", "2,765", True),
    ]
    for i, (label, *vals, hl) in enumerate(rows, start=1):
        fill = HL if hl else "FFFFFF"
        set_cell(t.cell(i, 0), label, size=9, bold=True, fill=fill)
        for j, v in enumerate(vals):
            set_cell(t.cell(i, j + 1), v, size=9, fill=fill, bold=(j == 5), align=PP_ALIGN.RIGHT, ml=0.02)

    # channel economics card
    card(s, 5.37, 1.62, 7.41, 2.72)
    para(tb(s, 5.54, 1.72, 7.1, 0.28), "Why believe the number — 2025 observed channel economics (deduped dataset)",
         size=11.5, color=INDIGO, bold=True, first=True, space_after=0)
    t = make_table(s, 5.54, 2.06, 7.07, 8, 5, [2.15, 0.95, 0.9, 1.03, 1.04], 0.3, 0.295)
    head_row(t, ["Channel", "Spend", "Regs", "Show-up", "₹/Attendee"], size=9)
    ch = [
        ("College Partnerships", "₹31K", "450", ("85.6%", GREEN), ("₹81", GREEN)),
        ("Student Referrals", "₹19K", "350", ("78.6%", BODY), ("₹69", GREEN)),
        ("Organic Search", "₹14K", "250", ("78.0%", BODY), ("₹72", BODY)),
        ("Community Groups", "₹16K", "200", ("82.5%", BODY), ("₹97", BODY)),
        ("Campus Ambassadors", "₹42K", "520", ("75.0%", BODY), ("₹108", BODY)),
        ("Paid Social", "₹93K", "680", ("50.0%", RED), ("₹274", RED)),
        ("Creator Partners", "₹59K", "350", ("50.0%", RED), ("₹337", RED)),
    ]
    for i, (name, spend, regs, (su, su_c), (rpa, rpa_c)) in enumerate(ch, start=1):
        fill = PANEL if i % 2 == 1 else "FFFFFF"
        set_cell(t.cell(i, 0), name, size=9.5, fill=fill)
        set_cell(t.cell(i, 1), spend, size=9.5, fill=fill, align=PP_ALIGN.RIGHT, ml=0.02)
        set_cell(t.cell(i, 2), regs, size=9.5, fill=fill, align=PP_ALIGN.RIGHT, ml=0.02)
        set_cell(t.cell(i, 3), su, size=9.5, fill=fill, color=su_c, bold=True, align=PP_ALIGN.RIGHT, ml=0.02)
        set_cell(t.cell(i, 4), rpa, size=9.5, fill=fill, color=rpa_c, bold=True, align=PP_ALIGN.RIGHT, ml=0.02)

    # unlocks card
    card(s, 5.37, 4.5, 7.41, 1.92)
    tf = tb(s, 5.54, 4.62, 7.08, 1.72)
    para(tf, "Three structural unlocks", size=11.5, color=INDIGO, bold=True, first=True, space_after=4)
    para(tf, [("1. Reallocate the broken 55%: ", {"bold": True, "color": INK}),
              ("Paid + Creators burned ₹152K (55% of budget) for 25.1% of attendees. Shift to sub-₹110/attendee, "
               "75–86% show-up channels; saturation modeled (CPS rises sub-linearly).", {})], size=10, space_after=4, line=1.12)
    para(tf, [("2. Attack the no-show leak: ", {"bold": True, "color": INK}),
              ("450 confirmed registrants never came (18.0% of confirmed). Reconfirmation lifts confirmed→attended "
               "82% → 85–90% on high-trust channels.", {})], size=10, space_after=4, line=1.12)
    para(tf, [("3. Referrals compound: ", {"bold": True, "color": INK}),
              ("observed ₹54 CAC — scale with the bigger registrant base + team offers.", {})], size=10, space_after=0, line=1.12)

    # confidence card
    card(s, 5.37, 6.48, 7.41, 0.6, fill=TINT, line=TINT_LN)
    tf = tb(s, 5.54, 6.55, 7.08, 0.5)
    para(tf, [("Confidence: ", {"bold": True, "color": INK}),
              ("Base needs only reallocation of observed behaviour — no new motion — to beat 2,200. Stretch needs 3 named "
               "motions, each measurable by Mar 20; if they fail we still land Base.  ", {}),
              ("[D]", {"bold": True, "color": INDIGO}), (" dataset   ", {"color": MUTE}),
              ("[R]", {"bold": True, "color": INDIGO}), (" researched   ", {"color": MUTE}),
              ("[A]", {"bold": True, "color": INDIGO}), (" assumption — full math in README", {"color": MUTE})],
         size=9, color=BODY, first=True, space_after=0, line=1.12)

    footer(s, "Sources: provided CampusFest 2025 dataset (deduplicated per data rules) · capacity & headroom assumptions labeled · detailed calculations in README")

    s.notes_slide.notes_text_frame.text = (
        "Open with: 'This number is built from our own 2025 channel data, not benchmarks.' "
        "Key beat: money was inverted — 55% of budget into the worst ₹/attendee channels. "
        "Base case needs NO new motion; stretch needs 3 measurable ones."
    )

# =====================================================================
# SLIDE 2
# =====================================================================
def slide2(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    header(s, "CAMPUSFEST MUMBAI 2026 · CHALLENGE A — ATTENDEE GROWTH",
           "Slide 2 · Where Will You Place Your Bets?", title_size=25)

    tf = tb(s, 0.55, 1.58, 12.23, 0.34)
    para(tf, [("Framework: ", {"color": BODY}),
              ("RICE", {"bold": True, "color": INDIGO}),
              (" (Reach × Impact × Confidence ÷ Effort), scored against 2025 observed data. ₹3.0L budget · 6 owners · 12 weeks. "
               "Retained floor: ₹40K Paid Social for retargeting warm audiences only — defense, not a bet.", {"color": BODY})],
         size=10.5, first=True, space_after=0)

    t = make_table(s, 0.55, 2.0, 12.23, 6, 8, [0.38, 1.75, 3.6, 1.5, 0.85, 1.75, 1.55, 0.85], 0.3, 0.56)
    head_row(t, ["#", "Bet", "Concept & why it works", "Incremental", "Budget", "Timeline & test", "KPI", "RICE"], size=9)
    bets = [
        ("1", "Reconfirmation & Show-Up Engine",
         [("WhatsApp/email cadence to ~2,500 confirmed: calendar holds, D-7/D-1 nudges, one-tap confirm, check-in fast lane. "
           "Cheapest attendees in the plan — they're already registered.", {})],
         "+120–150\n(30–40% of the 450 no-shows)", "₹15K",
         "Mar 20 → event · wave-1 cohort reconfirm % by D-14", "Reconfirm %, confirm→attended", "80"),
        ("2", "College Partnership Expansion",
         [("Scale best channel (₹81/attendee, 85.6% show-up): 38 → ~100 colleges, official fest tie-ins, bulk delegation "
           "sign-ups, inter-college competitions feeding registration.", {})],
         "+205", "₹62K", "Feb 1 → Mar 31 · # colleges signed by Mar 1", "Sign-ups/college, show-up %", "62"),
        ("3", "Referral Loop 2.0 — “Bring Your Crew”",
         [("Post-registration referral: group-of-4 discounts, college leaderboards, ambassador-verified invites. Only "
           "channel with compounding economics (observed CAC ₹54).", {})],
         "+160", "₹45K", "Feb 15 → Apr 5 · invites/registrant by Mar 25", "K-factor proxy, cohort CAC", "48"),
        ("4", "Creator Conversion Sprint",
         [("Kill broad creator reach (₹337/attendee, 50% show-up) → 8–10 conversion-focused creators doing campus "
           "takeovers inside partner colleges with tracked codes; frees ₹32K for bets 1–3.", {})],
         "+45 vs flat\n(+₹32K freed)", "₹27K", "Mar 1 → Apr 10 · code redemptions by Apr 1", "Redemptions/creator → attended", "31"),
        ("5", "Day-of Capture Engine",
         [("125 walk-ins already arrive organically. QR checkpoints at partner-college gates on Apr 12–13, group-of-4 "
           "arrival offers, on-ground capture team.", {})],
         "+110 walk-ins", "₹10K", "Apr 10 → 13 · QR scans/hr by Apr 12 noon", "Scans/hr, walk-in count", "26"),
    ]
    for i, (num, bet, concept_runs, inc, budget, timeline, kpi, rice) in enumerate(bets, start=1):
        fill = PANEL if i % 2 == 1 else "FFFFFF"
        set_cell(t.cell(i, 0), num, size=12, color=INDIGO, bold=True, fill=fill, align=PP_ALIGN.CENTER, ml=0.02)
        set_cell(t.cell(i, 1), bet, size=9, bold=True, fill=fill)
        set_cell(t.cell(i, 2), [(r[0], r[1]) for r in concept_runs], size=8.5, fill=fill)
        set_cell(t.cell(i, 3), inc, size=8.5, bold=True, fill=fill)
        set_cell(t.cell(i, 4), budget, size=9, fill=fill, align=PP_ALIGN.CENTER, ml=0.02)
        set_cell(t.cell(i, 5), timeline, size=8.5, fill=fill)
        set_cell(t.cell(i, 6), kpi, size=8.5, fill=fill)
        set_cell(t.cell(i, 7), rice, size=11, color=INDIGO, bold=True, fill=fill, align=PP_ALIGN.CENTER, ml=0.02)

    # bottom cards
    def verdict_card(x, title, items, fill, line, title_color):
        card(s, x, 5.35, 2.97, 1.68, fill=fill, line=line)
        tf = tb(s, x + 0.14, 5.45, 2.7, 1.5)
        para(tf, title, size=10, color=title_color, bold=True, first=True, space_after=4)
        for lead, rest in items:
            para(tf, [(lead, {"bold": True, "color": INK}), (rest, {})], size=8.6, space_after=3, line=1.1)

    verdict_card(0.55, "▲ DOUBLE DOWN (BETS 1–3)", [
        ("≈74% of incremental attendees for ₹122K", " — all at <₹85/attendee"),
        ("Reconfirmation", " = cheapest attendees in the plan; Partnerships = best observed efficiency; Referrals = only compounding channel"),
    ], GREEN_T, GREEN_L, GREEN)
    verdict_card(3.62, "▼ DEPRIORITIZE", [
        ("Broad Paid Social:", " cut ₹93K → ₹40K (−57%). 34% of budget for 24.6% of attendees at 50% show-up. Retargeting floor only."),
    ], RED_T, RED_L, RED)
    verdict_card(6.69, "✕ REJECT", [
        ("Celebrity headline act", " — ₹5–8L min; unverifiable lift"),
        ("Metro/OOH ads", " — no attribution, untestable cheaply"),
        ("Unproven channels", " — anything untestable by Mar 20 fails the timebox"),
    ], RED_T, RED_L, RED)
    verdict_card(9.76, "⇄ DEPENDENCIES & RISKS", [
        ("Bet 2 seeds Bet 3's", " registrant base; Bet 1's cadence carries referral prompts (sequenced)"),
        ("Bet 4 needs ≥40 colleges", " live (Bet 2 wave 1)"),
        ("Risks:", " partnerships saturate ~100 colleges [A]; referral abuse capped; WhatsApp limits batched"),
    ], PANEL, LINE, INDIGO)

    footer(s, "Overlap handled: bets target different funnel stages (confirm-leak · acquisition · post-reg viral · day-of) — contributions add, not double-count.")
    s.notes_slide.notes_text_frame.text = (
        "Make the bets explicit: double down on 1–3, cut Paid Social 57%, reject celebrity/OOH. "
        "Every bet has a number, a budget and a test date."
    )

# =====================================================================
# SLIDE 3
# =====================================================================
def slide3(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    header(s, "CAMPUSFEST MUMBAI 2026 · CHALLENGE A — ATTENDEE GROWTH",
           "Slide 3 · How Will You Know What's Working?", title_size=25)

    t = make_table(s, 0.55, 1.55, 12.23, 6, 5, [1.28, 1.62, 2.32, 4.45, 2.56], 0.3, 0.56)
    head_row(t, ["Bet", "Critical variable", "Leading indicator (early signal, D-23)", "Pre-committed thresholds", "Action on trigger"], size=9)

    def sc(v): return (v, {"bold": True, "color": GREEN})
    def ch(v): return (v, {"bold": True, "color": AMBER})
    def st(v): return (v, {"bold": True, "color": RED})

    rows = [
        ("1 · Reconfirmation", "Confirm → attended rate", "Reconfirm % of confirmed registrants by D-14 (wave-1 cohort)",
         [sc("≥75% → scale"), (": add wave-3 + group reminders  |  ", {}), ch("60–75% → change"), (": switch WhatsApp→email + ambassador calls  |  ", {}), st("<45% by D-10 → stop"), (" incentives, pivot ₹ to day-of", {})],
         "AI drafts revised cadence; owner approves → task auto-created on the board"),
        ("2 · Partnerships", "Colleges signed × sign-ups/college", "# colleges signed by Mar 1 (D-42)",
         [sc("≥40 → scale"), (": release wave-2 budget +₹15K  |  ", {}), ch("25–39 → change"), (": reassign pitch owner, add rev-share  |  ", {}), st("<15 by Mar 8 → stop"), (" expansion, move ₹15K to Referrals", {})],
         "Copilot re-runs funnel model with new mix, shows attendee delta before we commit"),
        ("3 · Referral loop", "Invites/registrant (K-factor proxy)", "Median invites per registrant by Mar 25",
         [sc("≥0.35 → scale"), (": leaderboard + bonus tier  |  ", {}), ch("0.20–0.35 → change"), (": A/B reward (discount vs merch)  |  ", {}), st("<0.10 by Mar 28 → kill"), (", reallocate to Partnerships", {})],
         "Copilot compares cohort CAC vs ₹54 baseline, recommends kill/scale with data"),
        ("4 · Creator sprint", "Redemptions per creator", "Code redemptions by Apr 1 per active creator",
         [sc("≥25 → scale"), (": extend 3 more creators  |  ", {}), ch("10–25 → change"), (": swap underperformers only  |  ", {}), st("<10 → stop"), (" early, revert ₹ to retargeting", {})],
         "Attribution view: code → registration → show-up, per creator"),
        ("5 · Day-of capture", "QR scans/hr at gates", "Scans + walk-in registrations by Apr 12 noon",
         [sc("≥80/hr → scale"), (": deploy 2nd QR team  |  ", {}), ch("40–80 → change"), (": move teams to highest-traffic gate  |  ", {}), st("<40 → stop"), (": stand down, fold into check-in desk", {})],
         "Real-time day-of tile: walk-ins vs 240 target, hour by hour"),
    ]
    for i, (bet, var, lead, thr_runs, action) in enumerate(rows, start=1):
        fill = PANEL if i % 2 == 1 else "FFFFFF"
        set_cell(t.cell(i, 0), bet, size=9, bold=True, color=INDIGO, fill=fill)
        set_cell(t.cell(i, 1), var, size=8.7, fill=fill)
        set_cell(t.cell(i, 2), lead, size=8.7, fill=fill)
        set_cell(t.cell(i, 3), [(txt, ov) for txt, ov in thr_runs], size=8.5, fill=fill)
        set_cell(t.cell(i, 4), action, size=8.7, fill=fill)

    def info_card(x, title, items, fill=PANEL, line=LINE, title_color=INDIGO):
        card(s, x, 4.62, 3.95, 2.4)
        tf = tb(s, x + 0.16, 4.74, 3.63, 2.2)
        para(tf, title, size=10.5, color=title_color, bold=True, first=True, space_after=5)
        for lead, rest in items:
            para(tf, [(lead, {"bold": True, "color": INK}), (rest, {})], size=8.8, space_after=4, line=1.12)

    info_card(0.55, "WHAT THE BUILT DASHBOARD DOES", [
        ("Live funnel vs versioned targets", " (2,200 visitors line) — reach → registration → confirmed → attended"),
        ("Per-bet KPI tiles", " with green/amber/red threshold bands exactly as the table above"),
        ("Budget pacing + live projection:", " the Slide 1 model runs on current budgets; every budget edit re-projects instantly"),
        ("Efficiency table", " sortable by ₹/attendee and show-up; bottleneck stage highlighted"),
    ])
    info_card(4.69, "HOW THE AI COPILOT DECIDES", [
        ("Diagnoses, not chat:", " “Paid Social CAC is over threshold — the break is at show-up, not clicks” — stage-level evidence from the database"),
        ("Recommends scale/change/stop", " with reasoning tied to these thresholds; separates observed data from assumptions"),
        ("Executes with confirmation:", " drafts the task → user approves → lands on the board with owner + deadline"),
        ("Admits gaps:", " answers only from our data; says “the data can't answer that” when a metric isn't tracked"),
    ])
    info_card(8.83, "THE META-EXPERIMENT", [
        ("Weekly 30-min growth review (Fridays):", " threshold check → reallocate within the ₹3.0L envelope → decision logged as a task in the same tool"),
        ("By Apr 5:", " ≥80% of budget sits behind bets that cleared their D-23 signal"),
        ("Failing bets die by pre-committed rules,", " not by sunk-cost debate — the dashboard makes the evidence undeniable"),
    ], fill=TINT, line=TINT_LN, title_color=INDIGO)

    footer(s, "Working product: analytics dashboard + campaign & task management + embedded AI copilot grounded in the dataset (demo + README submitted with this deck).")
    s.notes_slide.notes_text_frame.text = (
        "Emphasize pre-committed thresholds — decisions are made by rules set in advance, not sunk-cost debates. "
        "The dashboard + copilot ARE this slide, running live."
    )

# =====================================================================
# SLIDE 4 (story appendix)
# =====================================================================
def slide4(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    header(s, "APPENDIX · A NOTE BEYOND THE THREE SLIDES",
           "An Interesting Age of AI — the bug our own copilot caught", title_size=25)

    tf = tb(s, 0.55, 1.6, 6.95, 5.3)
    para(tf, [("So here's the thing nobody says out loud: we built an AI analyst into this product because the brief "
               "asked for one — and then it caught ", {}), ("me", {"bold": True, "color": INDIGO}), (".", {})],
         size=13.5, color=INK, bold=True, first=True, space_after=10, line=1.2)
    para(tf, [("Last night I asked our copilot a simple question — ", {}),
              ("“exact 2025 registrations, please.”", {"italic": True}),
              (" It said ", {}), ("2,800", {"bold": True, "color": INDIGO}),
              (". My dashboard said ", {}), ("2,840", {"bold": True, "color": INK}),
              (". I did what anyone would do — asked it again, slightly more rudely. Same answer. Three times.", {})],
         size=11, space_after=9, line=1.28)
    para(tf, [("My first instinct, obviously, was “the model is hallucinating.” It wasn't. The dataset readme says it "
               "plainly: the goals count only external people — ", {}),
              ("“distinct external people with a registration.”", {"italic": True}),
              (" My SQL was faithfully counting ", {}),
              ("40 internal test users", {"bold": True, "color": INDIGO}),
              (" straight into the funnel. To be fair, the AI was just reading the rules more carefully than its own "
               "maker. It stung a little, I won't lie.", {})],
         size=11, space_after=9, line=1.28)
    para(tf, [("The funny part is, it couldn't have done anything else. We built it to answer ", {}),
              ("only", {"bold": True, "color": INDIGO}),
              (" from database tool calls — no vibes, no flattery, no confident guessing. It doesn't know how to agree "
               "with me, and honestly, that's the whole point of it.", {})],
         size=11, space_after=9, line=1.28)
    para(tf, [("So the fix went everywhere at once — dashboard, projection model, the slide tables in this deck, the "
               "copilot's own context. One number, one source of truth. And the next morning it was still answering "
               "correctly, same numbers as the deck. No drama.", {})],
         size=11, space_after=0, line=1.28)

    # before/after card
    card(s, 7.75, 1.6, 5.03, 2.42)
    para(tb(s, 7.92, 1.7, 4.7, 0.26), "BEFORE → AFTER (THE 40 GHOSTS)", size=10, color=INDIGO, bold=True, first=True, space_after=0)
    t = make_table(s, 7.92, 2.04, 4.69, 6, 3, [1.79, 1.45, 1.45], 0.27, 0.335)
    head_row(t, ["Metric", "Was (wrong)", "Now (correct)"], size=8.5)
    ba = [
        ("Registrations", "2,840", "2,800"),
        ("Confirmed", "2,540", "2,500"),
        ("Attended (verified)", "2,090", "2,050"),
        ("₹ per attendee", "₹131", "₹134"),
        ("Miss vs 2,200 target", "−5.0%", "−6.8%"),
    ]
    for i, (m, was, now) in enumerate(ba, start=1):
        fill = PANEL if i % 2 == 1 else "FFFFFF"
        set_cell(t.cell(i, 0), m, size=8.8, fill=fill)
        set_cell(t.cell(i, 1), was, size=8.8, color=FAINT, fill=fill, italic=True)
        set_cell(t.cell(i, 2), now, size=8.8, color=GREEN, bold=True, fill=fill)

    # quote
    rect(s, 7.75, 4.18, 0.055, 0.86, fill=INDIGO)
    card(s, 7.8, 4.18, 4.98, 0.86, fill=TINT, line=None, radius=0.12)
    tf = tb(s, 7.98, 4.26, 4.68, 0.72)
    para(tf, "“The intern who double-checks everything is now a JSON file in our repo. Interesting age of AI, no?”",
         size=11, color=BODY, italic=True, first=True, space_after=0, line=1.2)

    # good news card
    card(s, 7.75, 5.22, 5.03, 1.78, fill=GREEN_T, line=GREEN_L)
    tf = tb(s, 7.92, 5.32, 4.7, 1.6)
    para(tf, "WHY THIS IS GOOD NEWS FOR THE PRODUCT", size=9.5, color=GREEN, bold=True, first=True, space_after=4)
    for lead, rest in [
        ("Grounded, not agreeable", " — it answers from the DB only, so it can't flatter you into a wrong number"),
        ("Admits gaps", " — ask it something the data doesn't track and it says so, plainly"),
        ("One source of truth", " — the deck, the app and the copilot quote the same numbers"),
        ("The story itself", " — if your AI catches your bug before your evaluator does, that's the product working"),
    ]:
        para(tf, [("•  " + lead, {"bold": True, "color": INK}), (rest, {})], size=8.8, space_after=3.5, line=1.1)

    footer(s, "Written by Ankit, not the AI. The AI checked it. Obviously. — CampusFest Mumbai 2026 · Challenge A · Ankit Rewar (23B2176)")
    s.notes_slide.notes_text_frame.text = (
        "Tell this as a personal anecdote if asked about AI usage. It doubles as evidence the copilot is genuinely "
        "grounded — it couldn't rubber-stamp a wrong number even when that number was mine."
    )

# =====================================================================
def build(pngs_unused=None):
    for out, with_story, title in [
        ("Ankit_Rewar_23B2176_Growth_Strategy.pptx", False,
         "RISA Growth APM Assignment - Ankit Rewar (23B2176)"),
        ("Ankit_Rewar_23B2176_Growth_Strategy_with_story.pptx", True,
         "RISA Growth APM Assignment (with AI story) - Ankit Rewar (23B2176)"),
    ]:
        prs = Presentation()
        prs.slide_width = Inches(13.333)
        prs.slide_height = Inches(7.5)
        slide1(prs); slide2(prs); slide3(prs)
        if with_story:
            slide4(prs)
        cp = prs.core_properties
        cp.title = title
        cp.author = "Ankit Rewar (23B2176)"
        prs.save(out)
        check = Presentation(out)
        print(f"saved {out} -> {len(list(check.slides))} slides, fully editable")

build()
