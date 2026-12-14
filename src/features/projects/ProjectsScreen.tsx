import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useMyProjects, useWorkspaceProjects } from "@/lib/api/economics";
import { formatShortDate } from "@/lib/compliance";
import { strings } from "@/strings";
import { space } from "@/theme/tokens";
import { Badge } from "@/ui/Badge";
import { Card } from "@/ui/Card";
import { QueryGate } from "@/ui/QueryGate";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

const t = strings.econ.marketplace;

/** Client projects list for either an Agent Workspace or a signed-in Client (Spec 0029 mobile parity). */
export function WorkspaceProjectsScreen({ workspaceId }: { workspaceId: string }) {
  const query = useWorkspaceProjects(workspaceId);
  const items = query.data ?? [];
  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.openProjects }} />
      <QueryGate queries={[query]}>
        {items.length === 0 ? (
          <Card>
            <Text variant="footnote" tone="textMuted">
              No client projects in this workspace yet.
            </Text>
          </Card>
        ) : (
          items.map((p) => (
            <Card key={p.id}>
              <View style={styles.row}>
                <Text bold>{p.title}</Text>
                <Badge label={p.status} tone={p.status === "active" ? "success" : "neutral"} />
              </View>
              <Text variant="caption" tone="textMuted">
                {p.kind.replaceAll("_", " ")}
                {p.source ? ` · ${p.source.replaceAll("_", " ")}` : ""} · Updated{" "}
                {formatShortDate(p.updated_at)}
              </Text>
            </Card>
          ))
        )}
      </QueryGate>
    </Screen>
  );
}

export function MyProjectsScreen() {
  const query = useMyProjects();
  const items = query.data ?? [];
  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.openProjects }} />
      <QueryGate queries={[query]}>
        {items.length === 0 ? (
          <Card>
            <Text variant="footnote" tone="textMuted">
              No active client projects yet.
            </Text>
          </Card>
        ) : (
          items.map((p) => (
            <Card key={p.id}>
              <View style={styles.row}>
                <Text bold>{p.title}</Text>
                <Badge label={p.status} tone={p.status === "active" ? "success" : "neutral"} />
              </View>
              <Text variant="caption" tone="textMuted">
                {p.provider_workspace_name || "Compliance practice"} · Updated{" "}
                {formatShortDate(p.updated_at)}
              </Text>
            </Card>
          ))
        )}
      </QueryGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[2],
  },
});
