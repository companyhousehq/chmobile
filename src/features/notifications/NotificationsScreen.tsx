import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { complianceApi, useInvalidateCompliance, useNotifications } from "@/lib/api/compliance";
import { formatShortDate } from "@/lib/compliance";
import { useAction } from "@/lib/useAction";
import { strings } from "@/strings";
import { space } from "@/theme/tokens";
import { Badge } from "@/ui/Badge";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Notice } from "@/ui/Notice";
import { QueryGate } from "@/ui/QueryGate";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

const t = strings.cmp.notifications;

/** Notifications inbox (Spec 0017 mobile parity). */
export function NotificationsScreen() {
  const query = useNotifications();
  const inv = useInvalidateCompliance();
  const markRead = useAction(async (id: string) => {
    await complianceApi.markRead(id);
    await inv.notifications();
  });
  const markAll = useAction(async () => {
    await complianceApi.markAllRead();
    await inv.notifications();
  });

  const data = query.data;
  const items = data?.items ?? [];
  const unread = data?.unread_count ?? 0;

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      {markRead.error ? <Notice tone="danger">{markRead.error}</Notice> : null}
      {markAll.error ? <Notice tone="danger">{markAll.error}</Notice> : null}
      <QueryGate queries={[query]}>
        <View style={styles.headerRow}>
          <Badge
            label={unread > 0 ? t.unread(unread) : t.allRead}
            tone={unread > 0 ? "accent" : "success"}
          />
          {unread > 0 ? (
            <Button
              label={t.markAllRead}
              variant="secondary"
              busy={markAll.pending}
              onPress={() => void markAll.run()}
            />
          ) : null}
        </View>
        {items.length === 0 ? (
          <Card>
            <Text bold>{t.empty}</Text>
            <Text variant="footnote" tone="textMuted">
              {t.emptyBody}
            </Text>
          </Card>
        ) : (
          items.map((item) => (
            <Card key={item.id}>
              <View style={styles.headerRow}>
                <Badge
                  label={item.category.replaceAll("_", " ")}
                  tone={item.read ? "neutral" : "accent"}
                />
                <Text variant="caption" tone="textMuted">
                  {formatShortDate(item.created_at)}
                </Text>
              </View>
              <Text bold>{item.title}</Text>
              {item.summary ? (
                <Text variant="footnote" tone="text2">
                  {item.summary}
                </Text>
              ) : null}
              {!item.read ? (
                <Button
                  label={t.markRead}
                  variant="secondary"
                  busy={markRead.pending}
                  onPress={() => void markRead.run(item.id)}
                />
              ) : null}
            </Card>
          ))
        )}
      </QueryGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[2],
  },
});
