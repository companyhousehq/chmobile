import { Stack, useRouter, type Href } from "expo-router";
import { useState } from "react";
import { useWorkspaceId } from "../workspace/useWorkspaceId";
import {
  DEFAULT_PERIOD,
  PERIODS,
  formatDays,
  formatNaira,
  formatRetention,
  monthLabel,
  periodLabel,
  relativeTime,
  type AnalyticsPeriod,
  type FeeAnalytics,
  type TeamRow,
} from "@/lib/analytics";
import { useAnalyticsSummary, useAnalyticsTeam } from "@/lib/api/analytics";
import { strings } from "@/strings";
import { Card } from "@/ui/Card";
import { Chips } from "@/ui/Chips";
import { Notice } from "@/ui/Notice";
import { QueryGate } from "@/ui/QueryGate";
import { Row } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

const t = strings.an;

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <Text variant="footnote" tone="textMuted">
        {label}
      </Text>
      <Text variant="title2" bold accessibilityLabel={`${label}: ${value}`}>
        {value}
      </Text>
    </Card>
  );
}

function Line({ label, value }: { label: string; value: string | number }) {
  return (
    <Text accessibilityLabel={`${label}: ${value}`}>
      {label}: {value}
    </Text>
  );
}

function FeeCard({ fees }: { fees: FeeAnalytics }) {
  return (
    <Card>
      <Text bold accessibilityRole="header">
        {t.fees.title}
      </Text>
      <Text variant="footnote" tone="textMuted">
        {t.fees.openLabel}
      </Text>
      <Line label={t.fees.professional} value={formatNaira(fees.open_professional_fee_minor)} />
      <Line label={t.fees.statutory} value={formatNaira(fees.open_estimated_statutory_fee_minor)} />
      <Text variant="footnote" tone="textMuted">
        {t.fees.completedLabel}
      </Text>
      <Line
        label={t.fees.professional}
        value={formatNaira(fees.completed_professional_fee_minor)}
      />
      <Line
        label={t.fees.statutory}
        value={formatNaira(fees.completed_estimated_statutory_fee_minor)}
      />
      <Text bold accessibilityRole="header">
        {t.fees.trendTitle}
      </Text>
      {fees.monthly_trend.map((m) => (
        <Card key={m.month}>
          <Text bold>{monthLabel(m.month)}</Text>
          <Text variant="footnote" tone="textMuted">
            {t.fees.trendRow(m.completed_engagements)}
          </Text>
          <Line label={t.fees.professional} value={formatNaira(m.professional_fee_minor)} />
          <Line label={t.fees.statutory} value={formatNaira(m.estimated_statutory_fee_minor)} />
        </Card>
      ))}
      {fees.excluded_non_ngn_engagements > 0 ? (
        <Notice tone="warning">{t.fees.excluded(fees.excluded_non_ngn_engagements)}</Notice>
      ) : null}
      <Notice>{t.fees.note}</Notice>
    </Card>
  );
}

function MemberCard({ row }: { row: TeamRow }) {
  return (
    <Card>
      <Text bold>{row.user.full_name}</Text>
      <Text variant="footnote" tone="textMuted">
        {row.user.role_name}
      </Text>
      <Text>
        {t.team.summary(row.account_lead_clients, row.active_engagements, row.overdue_milestones)}
      </Text>
      <Text>
        {t.team.summary2(row.completed_engagements, row.documents_uploaded, row.updates_posted)}
      </Text>
      <Text variant="footnote" tone="textMuted">
        {row.last_activity_at
          ? t.team.lastActive(relativeTime(row.last_activity_at))
          : t.team.noActivity}
      </Text>
    </Card>
  );
}

/** Performance KPIs, fees (when the API returns them), team workload and a link to the activity feed. */
export function PerformanceScreen() {
  const id = useWorkspaceId();
  const router = useRouter();
  const [period, setPeriod] = useState<AnalyticsPeriod>(DEFAULT_PERIOD);
  const summary = useAnalyticsSummary(id, period);
  const s = summary.data;
  const isAgency = s?.workspace_type === "agency";
  const team = useAnalyticsTeam(id, period, isAgency);

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      <Chips
        label={t.periodLabel}
        options={PERIODS.map((p) => ({ value: p, label: periodLabel(p) }))}
        value={period}
        onChange={setPeriod}
      />
      <QueryGate queries={[summary]}>
        {s ? (
          <>
            <Kpi label={t.kpis.activeClients} value={String(s.clients.active_clients)} />
            <Kpi
              label={t.kpis.retention}
              value={formatRetention(s.clients.client_retention_rate_pct)}
            />
            <Kpi label={t.kpis.completed} value={String(s.delivery.engagements_completed)} />
            <Kpi label={t.kpis.turnaround} value={formatDays(s.delivery.avg_completion_days)} />
            <Card>
              <Text bold accessibilityRole="header">
                {t.delivery.title}
              </Text>
              <Line label={t.delivery.newClients} value={s.clients.new_clients_in_period} />
              <Line label={t.delivery.endedClients} value={s.clients.ended_clients_in_period} />
              <Line label={t.delivery.created} value={s.delivery.engagements_created} />
              <Line label={t.delivery.cancelled} value={s.delivery.engagements_cancelled} />
              <Line label={t.delivery.open} value={s.delivery.open_engagements} />
              <Line label={t.delivery.paused} value={s.delivery.paused_engagements} />
              <Line label={t.delivery.overdue} value={s.delivery.overdue_milestones} />
              <Line label={t.delivery.documents} value={s.delivery.documents_uploaded} />
              <Line
                label={t.delivery.requestsCreated}
                value={s.delivery.document_requests_created}
              />
              <Line
                label={t.delivery.requestsFulfilled}
                value={s.delivery.document_requests_fulfilled}
              />
            </Card>
            {s.service_categories.length > 0 ? (
              <Card>
                <Text bold accessibilityRole="header">
                  {t.services.title}
                </Text>
                {s.service_categories.map((c) => (
                  <Line
                    key={c.key}
                    label={c.label}
                    value={t.services.row(c.open_engagements, c.completed_engagements)}
                  />
                ))}
              </Card>
            ) : null}
            {s.fee_analytics ? <FeeCard fees={s.fee_analytics} /> : null}
            {isAgency ? (
              <>
                <Text bold accessibilityRole="header">
                  {t.team.title}
                </Text>
                <QueryGate queries={[team]}>
                  {(team.data?.items ?? []).length === 0 ? (
                    <Text tone="text2">{t.team.empty}</Text>
                  ) : (
                    (team.data?.items ?? []).map((r) => <MemberCard key={r.user.id} row={r} />)
                  )}
                </QueryGate>
              </>
            ) : null}
            <Row
              title={t.activityTitle}
              hint={t.activityHint}
              onPress={() => router.push(`/w/${id}/performance/activity?period=${period}` as Href)}
            />
            <Notice>{t.readOnlyNote}</Notice>
          </>
        ) : null}
      </QueryGate>
    </Screen>
  );
}
