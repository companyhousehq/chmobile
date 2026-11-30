import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useWorkspaceId } from "../workspace/useWorkspaceId";
import {
  ACTIVITY_CATEGORIES,
  DEFAULT_PERIOD,
  PERIODS,
  categoryLabel,
  periodLabel,
  relativeTime,
  type ActivityCategory,
  type AnalyticsPeriod,
} from "@/lib/analytics";
import { useActivityFeed, useAnalyticsSummary, useAnalyticsTeam } from "@/lib/api/analytics";
import { strings } from "@/strings";
import { ActionSheet } from "@/ui/ActionSheet";
import { Badge } from "@/ui/Badge";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Chips } from "@/ui/Chips";
import { QueryGate } from "@/ui/QueryGate";
import { Row } from "@/ui/Row";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

const t = strings.an;
type CategoryChoice = ActivityCategory | "all";

/** The workspace activity feed: period and category chips, member sheet (agency), load more. */
export function ActivityFeedScreen() {
  const id = useWorkspaceId();
  const params = useLocalSearchParams<{ period?: string }>();
  const initial = PERIODS.find((p) => p === params.period) ?? DEFAULT_PERIOD;
  const [period, setPeriod] = useState<AnalyticsPeriod>(initial);
  const [category, setCategory] = useState<CategoryChoice>("all");
  const [actor, setActor] = useState<string | undefined>();
  const [sheet, setSheet] = useState(false);

  // The summary is cached from the Performance screen; it carries the workspace type.
  const isAgency = useAnalyticsSummary(id, period).data?.workspace_type === "agency";
  // Personal workspaces have no member filter and do not load the team.
  const team = useAnalyticsTeam(id, period, isAgency);
  const members = team.data?.items ?? [];
  const showMembers = isAgency && members.length > 0;
  const feed = useActivityFeed(id, {
    period,
    category: category === "all" ? undefined : category,
    actorUserId: actor,
  });
  const items = (feed.data?.pages ?? []).flatMap((p) => p.items);
  const actorName = members.find((m) => m.user.id === actor)?.user.full_name;

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.activityTitle }} />
      <Chips
        label={t.periodLabel}
        options={PERIODS.map((p) => ({ value: p, label: periodLabel(p) }))}
        value={period}
        onChange={setPeriod}
      />
      <Chips<CategoryChoice>
        label={t.feed.categoryLabel}
        options={[
          { value: "all", label: t.feed.categories.all },
          ...ACTIVITY_CATEGORIES.map((c) => ({ value: c, label: categoryLabel(c) })),
        ]}
        value={category}
        onChange={setCategory}
      />
      {showMembers ? (
        <>
          <Row
            title={t.feed.member}
            hint={actorName ?? t.feed.memberAll}
            onPress={() => setSheet(true)}
          />
          <ActionSheet
            visible={sheet}
            title={t.feed.memberPick}
            onClose={() => setSheet(false)}
            options={[
              {
                key: "all",
                label: t.feed.memberAll,
                selected: !actor,
                onSelect: () => setActor(undefined),
              },
              ...members.map((m) => ({
                key: m.user.id,
                label: m.user.full_name,
                hint: m.user.role_name,
                selected: actor === m.user.id,
                onSelect: () => setActor(m.user.id),
              })),
            ]}
          />
        </>
      ) : null}
      <QueryGate queries={[feed]}>
        {items.length === 0 ? (
          <Text tone="text2">{t.feed.empty}</Text>
        ) : (
          items.map((i) => {
            const when = relativeTime(i.occurred_at);
            return (
              <Card key={i.id}>
                <Text accessibilityLabel={t.feed.itemLabel(i.summary, when)}>{i.summary}</Text>
                <Text variant="footnote" tone="textMuted">
                  {when}
                </Text>
                <Badge label={categoryLabel(i.category)} tone="neutral" />
              </Card>
            );
          })
        )}
        {feed.hasNextPage ? (
          <Button
            label={feed.isFetchingNextPage ? t.feed.loadingMore : t.feed.loadMore}
            variant="secondary"
            disabled={feed.isFetchingNextPage}
            onPress={() => void feed.fetchNextPage()}
          />
        ) : null}
      </QueryGate>
    </Screen>
  );
}
