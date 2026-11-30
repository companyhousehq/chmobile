/**
 * Performance and team activity types and formatters (spec 0016). The app owns
 * its API types: nothing is imported from the web or the backend.
 */
import { strings } from "@/strings";

const t = strings.an;

export type AnalyticsPeriod = "7d" | "30d" | "90d" | "all";
export const PERIODS: AnalyticsPeriod[] = ["7d", "30d", "90d", "all"];
export const DEFAULT_PERIOD: AnalyticsPeriod = "30d";

export type ActivityCategory =
  "engagements" | "clients" | "documents" | "onboarding" | "team" | "settings" | "other";
export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  "engagements",
  "clients",
  "documents",
  "onboarding",
  "team",
  "settings",
  "other",
];

export interface FeeAnalytics {
  currency: string;
  open_professional_fee_minor: number;
  open_estimated_statutory_fee_minor: number;
  completed_professional_fee_minor: number;
  completed_estimated_statutory_fee_minor: number;
  excluded_non_ngn_engagements: number;
  monthly_trend: {
    month: string;
    completed_engagements: number;
    professional_fee_minor: number;
    estimated_statutory_fee_minor: number;
  }[];
  by_service_category: {
    key: string;
    open_professional_fee_minor: number;
    open_estimated_statutory_fee_minor: number;
    completed_professional_fee_minor: number;
    completed_estimated_statutory_fee_minor: number;
  }[];
}

export interface AnalyticsSummary {
  workspace_type: "agency" | "personal" | string;
  period: AnalyticsPeriod;
  period_start: string | null;
  period_end: string;
  clients: {
    active_clients: number;
    new_clients_in_period: number;
    ended_clients_in_period: number;
    client_retention_rate_pct: number | null;
  };
  delivery: {
    engagements_created: number;
    engagements_completed: number;
    engagements_cancelled: number;
    open_engagements: number;
    paused_engagements: number;
    overdue_milestones: number;
    avg_completion_days: number | null;
    documents_uploaded: number;
    document_requests_created: number;
    document_requests_fulfilled: number;
  };
  service_categories: {
    key: string;
    label: string;
    open_engagements: number;
    completed_engagements: number;
  }[];
  fee_analytics: FeeAnalytics | null;
}

export interface TeamRow {
  user: { id: string; full_name: string; role_name: string; status: string };
  account_lead_clients: number;
  active_engagements: number;
  overdue_milestones: number;
  completed_engagements: number;
  documents_uploaded: number;
  updates_posted: number;
  last_activity_at: string | null;
}

export interface AnalyticsTeam {
  period: AnalyticsPeriod;
  period_start: string | null;
  period_end: string;
  items: TeamRow[];
}

export interface ActivityItem {
  id: string;
  event_type: string;
  category: ActivityCategory | string;
  summary: string;
  actor: { id: string; full_name: string | null } | null;
  actor_label: string;
  company_id: string | null;
  company_name: string | null;
  target_type: string | null;
  target_id: string | null;
  occurred_at: string;
}

export interface ActivityPage {
  items: ActivityItem[];
  next_cursor: string | null;
}

export interface ActivityFilters {
  period: AnalyticsPeriod;
  category?: ActivityCategory;
  actorUserId?: string;
}

export function periodLabel(p: AnalyticsPeriod): string {
  return t.periods[p];
}

export function categoryLabel(c: string): string {
  return (t.feed.categories as Record<string, string>)[c] ?? t.feed.categories.other;
}

/** 66.7 -> "66.7%"; null -> "Not enough data". */
export function formatRetention(pct: number | null | undefined): string {
  if (pct == null) return t.kpis.retentionNone;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(1)}%`;
}

/** 5 -> "5 days"; null -> "No completed work yet". */
export function formatDays(days: number | null | undefined): string {
  if (days == null) return t.kpis.turnaroundNone;
  return t.kpis.days(Number.isInteger(days) ? String(days) : days.toFixed(1));
}

/** Minor units (kobo) as naira, e.g. 1250000 -> "₦12,500". */
export function formatNaira(minor: number): string {
  const n = minor / 100;
  const whole = Number.isInteger(n);
  const [i = "0", d] = n.toFixed(whole ? 0 : 2).split(".");
  return `₦${i.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${d ? `.${d}` : ""}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-06" -> "Jun 2026". */
export function monthLabel(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return month;
  const name = MONTHS[Number(m[2]) - 1];
  return name ? `${name} ${m[1]}` : month;
}

/** Query for the feed; `all` category and no member send nothing. */
export function activityQuery(f: ActivityFilters, cursor?: string | null) {
  return {
    period: f.period,
    category: f.category,
    actor_user_id: f.actorUserId,
    limit: 30,
    cursor: cursor ?? undefined,
  };
}

/** A short relative time such as "5 min ago", "3 h ago", "2 days ago"; older dates are shown as a date. */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const ms = now.getTime() - then.getTime();
  if (Number.isNaN(ms)) return "";
  const min = Math.floor(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} day${d === 1 ? "" : "s"} ago`;
  return `${then.getUTCDate()} ${MONTHS[then.getUTCMonth()]} ${then.getUTCFullYear()}`;
}
