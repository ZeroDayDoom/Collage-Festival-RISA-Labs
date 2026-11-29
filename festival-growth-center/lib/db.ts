import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const SOURCE_DB = path.join(process.cwd(), "data", "campusfest.db");

/**
 * Resolve a writable DB path.
 * - Local dev: use the shipped DB in ./data directly.
 * - Vercel/serverless: the project filesystem is read-only (except /tmp),
 *   so copy the shipped DB to /tmp on cold start and use it there.
 *   Writes persist per warm instance; the shipped file always re-seeds a cold start.
 */
function resolveDbPath(): string {
  try {
    fs.accessSync(SOURCE_DB, fs.constants.W_OK);
    return SOURCE_DB;
  } catch {
    const tmpDb = path.join("/tmp", "campusfest.db");
    if (!fs.existsSync(tmpDb)) {
      fs.copyFileSync(SOURCE_DB, tmpDb);
    }
    return tmpDb;
  }
}

const DB_PATH = resolveDbPath();

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH, { readonly: false });
    _db.pragma("journal_mode = WAL");
  }
  return _db;
}

export interface FunnelSummary {
  impressions: number;
  clicks: number;
  reach: number;
  sessions: number;
  reg_starts: number;
  external_people: number;
  registrations: number;
  confirmed: number;
  attended: number;
  spend: number;
  cac: number; // per registration
  cost_per_attendee: number;
  reg_rate_from_sessions: number; // registrations / sessions
  confirm_rate: number; // confirmed / registrations
  showup_rate: number; // attended / registrations
}

/** Latest registration-history version per registration (as-of a date, no future leakage). */
export function latestStatuses(asOf?: string): { registration_id: string; person_id: string; status: string; campaign_id: string | null }[] {
  const db = getDb();
  const cutoff = asOf ? `WHERE effective_at <= '${asOf}'` : "";
  const rows = db
    .prepare(
      `SELECT rh.registration_id, rh.person_id, rh.status, r.campaign_id
       FROM registration_history rh
       JOIN registrations r ON r.registration_id = rh.registration_id
       WHERE rh.effective_at = (
         SELECT MAX(effective_at) FROM registration_history rh2
         WHERE rh2.registration_id = rh.registration_id ${asOf ? `AND rh2.effective_at <= '${asOf}'` : ""}
       )
       GROUP BY rh.registration_id`
    )
    .all() as any[];
  return rows;
}

export function getFunnelSummary(asOf?: string): FunnelSummary {
  const db = getDb();
  const agg = db
    .prepare(
      `SELECT SUM(impressions) impressions, SUM(clicks) clicks, SUM(reported_reach) reach,
              SUM(landing_page_sessions) sessions, SUM(registration_starts) reg_starts,
              SUM(marketing_spend_inr) spend
       FROM campaign_daily ${asOf ? `WHERE activity_date <= '${asOf}'` : ""}`
    )
    .get() as any;
  const external = db
    .prepare(
      `SELECT COUNT(DISTINCT person_id) n FROM people
       WHERE person_type='external' ${asOf ? `AND first_seen_at <= '${asOf}'` : ""}`
    )
    .get() as any;
  const regs = db
    .prepare(
      `SELECT COUNT(DISTINCT r.person_id) n FROM registrations r
       JOIN people p ON p.person_id = r.person_id AND p.person_type='external'
       ${asOf ? `WHERE r.registered_at <= '${asOf}'` : ""}`
    )
    .get() as any;
  const statuses = latestStatuses(asOf);
  // External people only — dataset target semantics ("distinct external people")
  const extIds = new Set(
    (db.prepare(`SELECT person_id FROM people WHERE person_type='external'`).all() as any[]).map((r) => r.person_id)
  );
  const confirmed = new Set(statuses.filter((s) => s.status === "confirmed" && extIds.has(s.person_id)).map((s) => s.person_id)).size;
  const attRow = db
    .prepare(
      `SELECT COUNT(DISTINCT c.person_id) n FROM checkins c
       JOIN people p ON p.person_id = c.person_id AND p.person_type='external'
       WHERE c.result='admitted' AND c.verification='verified' ${asOf ? `AND c.occurred_at <= '${asOf}'` : ""}`
    )
    .get() as any;
  const registrations = regs.n;
  const attended = attRow.n;
  const spend = agg.spend ?? 0;
  return {
    impressions: agg.impressions ?? 0,
    clicks: agg.clicks ?? 0,
    reach: agg.reach ?? 0,
    sessions: agg.sessions ?? 0,
    reg_starts: agg.reg_starts ?? 0,
    external_people: external.n,
    registrations,
    confirmed,
    attended,
    spend,
    cac: registrations ? spend / registrations : 0,
    cost_per_attendee: attended ? spend / attended : 0,
    reg_rate_from_sessions: agg.sessions ? registrations / agg.sessions : 0,
    confirm_rate: registrations ? confirmed / registrations : 0,
    showup_rate: registrations ? attended / registrations : 0,
  };
}

export interface CampaignPerf {
  campaign_id: string;
  campaign_name: string;
  channel: string;
  owner_name: string;
  active: number;
  budget_inr: number;
  spend: number;
  impressions: number;
  clicks: number;
  sessions: number;
  reg_starts: number;
  registrations: number;
  confirmed: number;
  attended: number;
  cac: number;
  cost_per_attendee: number;
  confirm_rate: number;
  showup_rate: number;
  reg_rate: number;
}

export function getCampaignPerformance(): CampaignPerf[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.campaign_id, c.campaign_name, c.channel, c.owner_name, c.active, c.budget_inr,
              COALESCE(d.spend,0) spend, COALESCE(d.impressions,0) impressions, COALESCE(d.clicks,0) clicks,
              COALESCE(d.sessions,0) sessions, COALESCE(d.starts,0) reg_starts
       FROM campaigns c
       LEFT JOIN (SELECT campaign_id, SUM(marketing_spend_inr) spend, SUM(impressions) impressions,
                         SUM(clicks) clicks, SUM(landing_page_sessions) sessions, SUM(registration_starts) starts
                  FROM campaign_daily GROUP BY campaign_id) d ON d.campaign_id = c.campaign_id
       ORDER BY spend DESC`
    )
    .all() as any[];

  const regRows = db
    .prepare(
      `SELECT r.campaign_id, COUNT(DISTINCT r.person_id) n FROM registrations r
       JOIN people p ON p.person_id=r.person_id AND p.person_type='external'
       GROUP BY r.campaign_id`
    )
    .all() as any[];
  const statuses = latestStatuses();
  const extIds = new Set(
    (db.prepare(`SELECT person_id FROM people WHERE person_type='external'`).all() as any[]).map((r) => r.person_id)
  );
  const confByCamp: Record<string, Set<string>> = {};
  for (const s of statuses) {
    if (s.status === "confirmed" && s.campaign_id && extIds.has(s.person_id)) {
      (confByCamp[s.campaign_id] ??= new Set()).add(s.person_id);
    }
  }
  const attRows = db
    .prepare(
      `SELECT c.campaign_id, COUNT(DISTINCT c.person_id) n FROM checkins c
       JOIN people p ON p.person_id = c.person_id AND p.person_type='external'
       WHERE c.result='admitted' AND c.verification='verified' AND c.campaign_id IS NOT NULL
       GROUP BY c.campaign_id`
    )
    .all() as any[];

  const regMap = Object.fromEntries(regRows.map((r) => [r.campaign_id, r.n]));
  const attMap = Object.fromEntries(attRows.map((r) => [r.campaign_id, r.n]));

  return rows.map((r) => {
    const registrations = regMap[r.campaign_id] ?? 0;
    const confirmed = confByCamp[r.campaign_id]?.size ?? 0;
    const attended = attMap[r.campaign_id] ?? 0;
    return {
      ...r,
      registrations,
      confirmed,
      attended,
      cac: registrations ? r.spend / registrations : 0,
      cost_per_attendee: attended ? r.spend / attended : 0,
      confirm_rate: registrations ? confirmed / registrations : 0,
      showup_rate: registrations ? attended / registrations : 0,
      reg_rate: r.sessions ? registrations / r.sessions : 0,
    } as CampaignPerf;
  });
}

export interface TargetVersion {
  effective_at: string;
  identified_external_people_goal: number;
  registration_goal: number;
  unique_external_visitors_goal: number;
  marketing_budget_inr: number;
  target_version: string;
}

export function getTargets(): TargetVersion[] {
  return getDb()
    .prepare(`SELECT * FROM targets ORDER BY effective_at`)
    .all() as any[];
}

/** Target in effect as-of a date (versioned targets). */
export function targetInEffect(asOf?: string): TargetVersion {
  const ts = getTargets();
  if (!asOf) return ts[ts.length - 1];
  const asOfTs = new Date(asOf).getTime();
  let cur = ts[0];
  for (const t of ts) {
    if (new Date(t.effective_at).getTime() <= asOfTs) cur = t;
  }
  return cur;
}

export function getDailyTrend(): { date: string; spend: number; sessions: number; registrations: number; cumulative_regs: number }[] {
  const db = getDb();
  const spendRows = db
    .prepare(
      `SELECT DATE(activity_date) date, SUM(marketing_spend_inr) spend, SUM(landing_page_sessions) sessions
       FROM campaign_daily GROUP BY DATE(activity_date) ORDER BY DATE(activity_date)`
    )
    .all() as any[];
  const regRows = db
    .prepare(
      `SELECT DATE(r.registered_at) date, COUNT(DISTINCT r.person_id) n
       FROM registrations r JOIN people p ON p.person_id=r.person_id AND p.person_type='external'
       GROUP BY DATE(r.registered_at)`
    )
    .all() as any[];
  const regMap = Object.fromEntries(regRows.map((r) => [r.date, r.n]));
  let cum = 0;
  return spendRows.map((r) => {
    const regs = regMap[r.date] ?? 0;
    cum += regs;
    return { date: r.date, spend: r.spend ?? 0, sessions: r.sessions ?? 0, registrations: regs, cumulative_regs: cum };
  });
}

/** Live projection using the Slide 1 model: per-channel observed rates + saturation + reconfirmation lifts. */
export function projectAttendees(): { base: number; stretch: number; perCampaign: { campaign_name: string; spend: number; projected_base: number; projected_stretch: number }[] } {
  const camps = getCampaignPerformance();
  // Saturation headroom per channel [Assumption] — CPS rises sub-linearly with spend scale
  const HEADROOM: Record<string, number> = {
    ambassadors: 2.2, paid_social: 3.0, creators: 2.5, college_partners: 2.6,
    referrals: 2.4, organic: 1.3, community: 2.0,
  };
  // Stretch show-up overrides [Assumption]: reconfirmation engine + focused motions
  const STRETCH_SHOWUP: Record<string, number> = {
    college_partners: 0.9, referrals: 0.85, organic: 0.8, community: 0.87,
    ambassadors: 0.82, paid_social: 0.6, creators: 0.58,
  };
  const STRETCH_REG_UPLIFT = 1.1;

  let base = 0, stretch = 0;
  const perCampaign: any[] = [];
  for (const c of camps) {
    if (!c.active || c.budget_inr <= 0 || c.sessions <= 0) {
      perCampaign.push({ campaign_name: c.campaign_name, spend: c.active ? c.budget_inr : 0, projected_base: 0, projected_stretch: 0 });
      continue;
    }
    const cps = c.spend / c.sessions; // observed cost per session
    const scale = c.budget_inr / c.spend;
    const h = HEADROOM[c.channel] ?? 2.0;
    const effCps = cps * Math.pow(scale, 1 / h);
    const sessions = c.budget_inr / effCps;
    const rr = Math.min(c.reg_rate, 0.3);
    const cf = Math.min(c.confirm_rate, 0.97);
    // confirmed→attended rate (NOT attended/registrations) — matches the Slide 1 model
    const suFromConf = c.confirmed ? c.attended / c.confirmed : 0;
    const suBase = Math.min(suFromConf, 0.95);
    const regsB = sessions * rr;
    const attB = regsB * cf * suBase;
    const suS = STRETCH_SHOWUP[c.channel] ?? Math.min(suFromConf * 1.08, 0.95);
    const attS = regsB * STRETCH_REG_UPLIFT * cf * suS;
    base += attB;
    stretch += attS;
    perCampaign.push({ campaign_name: c.campaign_name, spend: c.budget_inr, projected_base: Math.round(attB), projected_stretch: Math.round(attS) });
  }
  const walkinBase = 130, walkinStretch = 240; // [Data 125 observed 2025 + Assumption uplift]
  return { base: Math.round(base + walkinBase), stretch: Math.round(stretch + walkinStretch), perCampaign };
}

export function getBudgetPacing(): { total_budget: number; spend_to_date: number; planned_budget: number; pacing_pct: number } {
  const db = getDb();
  const target = targetInEffect();
  const spend = (db.prepare(`SELECT COALESCE(SUM(marketing_spend_inr),0) s FROM campaign_daily`).get() as any).s;
  const planned = (db.prepare(`SELECT COALESCE(SUM(budget_inr),0) b FROM campaigns WHERE active=1`).get() as any).b;
  return {
    total_budget: target.marketing_budget_inr,
    spend_to_date: spend,
    planned_budget: planned,
    pacing_pct: target.marketing_budget_inr ? spend / target.marketing_budget_inr : 0,
  };
}
