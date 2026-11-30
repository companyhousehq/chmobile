import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  activityQuery,
  type ActivityFilters,
  type ActivityPage,
  type AnalyticsPeriod,
  type AnalyticsSummary,
  type AnalyticsTeam,
} from "../analytics";
import { useMe } from "./queries";
import { api } from "./runtime";

/**
 * Performance and activity endpoints (spec 0016). Keys are user-namespaced:
 * ['u', userId, 'ws', workspaceId, 'analytics', part, ...]. Response bodies are
 * never logged.
 */
const base = (id: string) => `/v1/workspaces/${encodeURIComponent(id)}/analytics`;

export const analyticsApi = {
  summary: (id: string, period: AnalyticsPeriod) =>
    api.request<AnalyticsSummary>(`${base(id)}/summary`, { query: { period } }),
  team: (id: string, period: AnalyticsPeriod) =>
    api.request<AnalyticsTeam>(`${base(id)}/team`, { query: { period } }),
  activity: (id: string, filters: ActivityFilters, cursor?: string | null) =>
    api.request<ActivityPage>(`${base(id)}/activity`, { query: activityQuery(filters, cursor) }),
};

export function useAnalyticsSummary(workspaceId: string, period: AnalyticsPeriod) {
  const userId = useMe().data?.id;
  return useQuery({
    queryKey: ["u", userId ?? "", "ws", workspaceId, "analytics", "summary", period],
    enabled: !!userId && !!workspaceId,
    queryFn: () => analyticsApi.summary(workspaceId, period),
  });
}

export function useAnalyticsTeam(workspaceId: string, period: AnalyticsPeriod, enabled = true) {
  const userId = useMe().data?.id;
  return useQuery({
    queryKey: ["u", userId ?? "", "ws", workspaceId, "analytics", "team", period],
    enabled: !!userId && !!workspaceId && enabled,
    queryFn: () => analyticsApi.team(workspaceId, period),
  });
}

export function useActivityFeed(workspaceId: string, filters: ActivityFilters) {
  const userId = useMe().data?.id;
  return useInfiniteQuery({
    queryKey: [
      "u",
      userId ?? "",
      "ws",
      workspaceId,
      "analytics",
      "activity",
      filters.period,
      filters.category ?? "",
      filters.actorUserId ?? "",
    ],
    enabled: !!userId && !!workspaceId,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => analyticsApi.activity(workspaceId, filters, pageParam),
    getNextPageParam: (p: ActivityPage) => p.next_cursor ?? undefined,
  });
}
