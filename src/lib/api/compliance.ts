import { useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AssistantComplianceReport,
  AssistantMessage,
  AssistantThread,
  CalendarSummary,
  ClosureStatusResponse,
  CompanyComplianceSummary,
  ComplianceTaskItem,
  NotificationPage,
  UserDataExportItem,
} from "../compliance";
import { useMe } from "./queries";
import { api } from "./runtime";

const enc = encodeURIComponent;
const co = (id: string) => `/v1/companies/${enc(id)}`;

export const complianceKeys = {
  notifications: (uid: string) => ["u", uid, "notifications"] as const,
  exports: (uid: string) => ["u", uid, "privacy", "exports"] as const,
  closure: (uid: string) => ["u", uid, "privacy", "closure"] as const,
  obligations: (uid: string, companyId: string) =>
    ["u", uid, "co", companyId, "obligations"] as const,
  calendar: (uid: string, companyId: string) => ["u", uid, "co", companyId, "calendar"] as const,
  assistantThreads: (uid: string, companyId: string) =>
    ["u", uid, "co", companyId, "assistant", "threads"] as const,
  assistantMessages: (uid: string, companyId: string, threadId: string) =>
    ["u", uid, "co", companyId, "assistant", "messages", threadId] as const,
  assistantReport: (uid: string, companyId: string) =>
    ["u", uid, "co", companyId, "assistant", "report"] as const,
};

export const complianceApi = {
  listNotifications: () => api.request<NotificationPage>("/v1/me/notifications"),
  markRead: (id: string) =>
    api.request<void>(`/v1/me/notifications/${enc(id)}/read`, { method: "POST" }),
  markAllRead: () => api.request<void>("/v1/me/notifications/read-all", { method: "POST" }),

  listExports: () =>
    api.request<{ items: UserDataExportItem[] }>("/v1/me/data-exports").then((r) => r.items ?? []),
  requestExport: () => api.request<UserDataExportItem>("/v1/me/data-exports", { method: "POST" }),
  closureCheck: () => api.request<ClosureStatusResponse>("/v1/me/closure-check"),
  requestClosure: (password: string, reason?: string) =>
    api.request<ClosureStatusResponse>("/v1/me/closure-request", {
      method: "POST",
      body: { password, reason: reason ?? "" },
    }),
  cancelClosure: () =>
    api.request<ClosureStatusResponse>("/v1/me/closure-request", { method: "DELETE" }),

  getObligations: (companyId: string) =>
    api.request<CompanyComplianceSummary>(`${co(companyId)}/obligations`),
  evaluateObligations: (companyId: string) =>
    api.request<CompanyComplianceSummary>(`${co(companyId)}/obligations/evaluate`, {
      method: "POST",
    }),

  getCalendar: (companyId: string) =>
    api.request<CalendarSummary>(`${co(companyId)}/compliance-tasks`),
  generateTasks: (companyId: string) =>
    api.request<CalendarSummary>(`${co(companyId)}/compliance-tasks/generate`, { method: "POST" }),
  createTask: (
    companyId: string,
    body: { title: string; service_category: string; due_date?: string; description?: string },
  ) =>
    api.request<ComplianceTaskItem>(`${co(companyId)}/compliance-tasks`, {
      method: "POST",
      body,
    }),
  updateTask: (
    companyId: string,
    taskId: string,
    body: { status?: string; completion_notes?: string; filing_reference?: string },
  ) =>
    api.request<ComplianceTaskItem>(`${co(companyId)}/compliance-tasks/${enc(taskId)}`, {
      method: "PATCH",
      body,
    }),

  listThreads: (companyId: string) =>
    api
      .request<{ items: AssistantThread[] }>(`${co(companyId)}/assistant/threads`)
      .then((r) => r.items ?? []),
  createThread: (companyId: string, title?: string) =>
    api.request<AssistantThread>(`${co(companyId)}/assistant/threads`, {
      method: "POST",
      body: { title: title ?? "" },
    }),
  listMessages: (companyId: string, threadId: string) =>
    api
      .request<{ items: AssistantMessage[] }>(
        `${co(companyId)}/assistant/threads/${enc(threadId)}/messages`,
      )
      .then((r) => r.items ?? []),
  sendMessage: (companyId: string, threadId: string, content: string) =>
    api.request<{ user_message: AssistantMessage; assistant_message: AssistantMessage }>(
      `${co(companyId)}/assistant/threads/${enc(threadId)}/messages`,
      { method: "POST", body: { content } },
    ),
  getReport: (companyId: string) =>
    api.request<AssistantComplianceReport>(`${co(companyId)}/assistant/report`),
};

export function useNotifications() {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: complianceKeys.notifications(uid ?? ""),
    enabled: !!uid,
    queryFn: complianceApi.listNotifications,
  });
}

export function usePrivacyExports() {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: complianceKeys.exports(uid ?? ""),
    enabled: !!uid,
    queryFn: complianceApi.listExports,
  });
}

export function useClosureStatus() {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: complianceKeys.closure(uid ?? ""),
    enabled: !!uid,
    queryFn: complianceApi.closureCheck,
  });
}

export function useCompanyObligations(companyId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: complianceKeys.obligations(uid ?? "", companyId),
    enabled: !!uid && !!companyId,
    queryFn: () => complianceApi.getObligations(companyId),
  });
}

export function useCompanyCalendar(companyId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: complianceKeys.calendar(uid ?? "", companyId),
    enabled: !!uid && !!companyId,
    queryFn: () => complianceApi.getCalendar(companyId),
  });
}

export function useAssistantThreads(companyId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: complianceKeys.assistantThreads(uid ?? "", companyId),
    enabled: !!uid && !!companyId,
    queryFn: () => complianceApi.listThreads(companyId),
  });
}

export function useAssistantMessages(companyId: string, threadId: string | null) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: complianceKeys.assistantMessages(uid ?? "", companyId, threadId ?? ""),
    enabled: !!uid && !!companyId && !!threadId,
    queryFn: () => complianceApi.listMessages(companyId, threadId ?? ""),
  });
}

export function useAssistantReport(companyId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: complianceKeys.assistantReport(uid ?? "", companyId),
    enabled: !!uid && !!companyId,
    queryFn: () => complianceApi.getReport(companyId),
  });
}

export function useInvalidateCompliance() {
  const qc = useQueryClient();
  const uid = useMe().data?.id ?? "";
  return {
    notifications: () => qc.invalidateQueries({ queryKey: complianceKeys.notifications(uid) }),
    privacy: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: complianceKeys.exports(uid) }),
        qc.invalidateQueries({ queryKey: complianceKeys.closure(uid) }),
      ]),
    obligations: (companyId: string) =>
      qc.invalidateQueries({ queryKey: complianceKeys.obligations(uid, companyId) }),
    calendar: (companyId: string) =>
      qc.invalidateQueries({ queryKey: complianceKeys.calendar(uid, companyId) }),
    assistant: (companyId: string, threadId?: string | null) =>
      Promise.all([
        qc.invalidateQueries({ queryKey: complianceKeys.assistantThreads(uid, companyId) }),
        threadId
          ? qc.invalidateQueries({
              queryKey: complianceKeys.assistantMessages(uid, companyId, threadId),
            })
          : Promise.resolve(),
      ]),
  };
}
