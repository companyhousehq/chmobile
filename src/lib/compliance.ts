/**
 * Independent mobile types & helpers for Notifications (0017), NDPA Privacy (0018),
 * Regulatory Engine & Obligations (0020), Compliance Calendar & Tasks (0021),
 * and AI Compliance Officer (0022).
 */

export interface NotificationItem {
  id: string;
  event_type: string;
  category: string;
  title: string;
  summary: string;
  link_path: string | null;
  read: boolean;
  created_at: string;
}

export interface NotificationPage {
  items: NotificationItem[];
  next_cursor: string | null;
  unread_count: number;
}

export interface UserDataExportItem {
  id: string;
  status: string;
  error_code?: string;
  expires_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface ClosureBlockerItem {
  kind: string;
  target_id?: string;
  target_name: string;
  message: string;
}

export interface ClosureStatusResponse {
  can_close: boolean;
  closure_requested_at?: string;
  closure_scheduled_for?: string;
  erased_at?: string;
  blockers: ClosureBlockerItem[];
}

export interface CompanyObligationItem {
  id: string;
  company_id: string;
  obligation_id: string;
  code: string;
  authority_key: string;
  authority_name: string;
  authority_short_name: string;
  service_category_key: string;
  title: string;
  summary: string;
  legislation_reference: string;
  official_source_title: string;
  official_source_url?: string | null;
  filing_frequency: string;
  deadline_summary: string;
  content_status: string;
  verified_at?: string | null;
  effective_status: string;
  match_reasons: string[];
}

export interface CompanyComplianceSummary {
  company_id: string;
  applicable_count: number;
  conditional_count: number;
  pending_count: number;
  exempt_count: number;
  not_applicable_count: number;
  items: CompanyObligationItem[];
}

export interface ComplianceTaskItem {
  id: string;
  company_id: string;
  title: string;
  description: string;
  service_category: string;
  status: string;
  is_overdue: boolean;
  due_date?: string | null;
  recurrence: string;
  filing_reference: string;
  completion_notes: string;
  completed_at?: string | null;
  due_date_pending_verification?: boolean;
}

export interface CalendarSummary {
  company_id: string;
  total: number;
  upcoming: number;
  in_progress: number;
  overdue: number;
  blocked: number;
  completed: number;
  tasks: ComplianceTaskItem[];
}

export interface AssistantCitation {
  obligation_id?: string | null;
  authority_short_name: string;
  code?: string;
  title: string;
  official_source_title: string;
  content_status: string;
}

export interface AssistantThread {
  id: string;
  company_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AssistantMessage {
  id: string;
  thread_id: string;
  role: string;
  content: string;
  verified_facts: string[];
  interpretation: string;
  uncertain_items: string[];
  citations: AssistantCitation[];
  created_at: string;
}

export interface AssistantComplianceReport {
  company_id: string;
  company_name: string;
  generated_at: string;
  applicable_count: number;
  pending_rule_count: number;
  unverified_rules: number;
  open_tasks: number;
  overdue_tasks: number;
  completed_tasks: number;
  disclaimer: string;
}

export type BadgeTone = "accent" | "success" | "warning" | "danger" | "info" | "neutral";

export function obligationStatusMeta(status: string): { label: string; tone: BadgeTone } {
  switch (status) {
    case "applicable":
      return { label: "Applicable", tone: "accent" };
    case "conditional":
      return { label: "Conditional", tone: "warning" };
    case "pending":
      return { label: "Needs review", tone: "warning" };
    case "exempt":
      return { label: "Exempt", tone: "success" };
    case "not_applicable":
      return { label: "Not applicable", tone: "neutral" };
    default:
      return { label: status.replaceAll("_", " "), tone: "neutral" };
  }
}

export function taskStatusMeta(
  status: string,
  isOverdue: boolean,
): { label: string; tone: BadgeTone } {
  if (status === "completed") return { label: "Completed", tone: "success" };
  if (isOverdue) return { label: "Overdue", tone: "danger" };
  switch (status) {
    case "in_progress":
      return { label: "In progress", tone: "accent" };
    case "blocked":
      return { label: "Blocked", tone: "warning" };
    case "upcoming":
    case "not_started":
      return { label: "Upcoming", tone: "info" };
    default:
      return { label: status.replaceAll("_", " "), tone: "neutral" };
  }
}

export function exportStatusTone(status: string): BadgeTone {
  switch (status) {
    case "ready":
      return "success";
    case "queued":
      return "warning";
    case "failed":
      return "danger";
    default:
      return "neutral";
  }
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}
