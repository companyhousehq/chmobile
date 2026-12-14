import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useCompanyId } from "@/features/company/useCompanyId";
import { complianceApi, useCompanyCalendar, useInvalidateCompliance } from "@/lib/api/compliance";
import { formatShortDate, taskStatusMeta } from "@/lib/compliance";
import { useAction } from "@/lib/useAction";
import { strings } from "@/strings";
import { space } from "@/theme/tokens";
import { Badge } from "@/ui/Badge";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Chips } from "@/ui/Chips";
import { Notice } from "@/ui/Notice";
import { QueryGate } from "@/ui/QueryGate";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { TextField } from "@/ui/TextField";

const t = strings.cmp.calendar;

type TaskFilter = "open" | "overdue" | "completed" | "all";

/** Compliance calendar and tasks (Spec 0021 mobile parity). */
export function CalendarScreen() {
  const companyId = useCompanyId();
  const query = useCompanyCalendar(companyId);
  const inv = useInvalidateCompliance();

  const [filter, setFilter] = useState<TaskFilter>("open");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [banner, setBanner] = useState<string | null>(null);

  const generate = useAction(async () => {
    setBanner(null);
    await complianceApi.generateTasks(companyId);
    await inv.calendar(companyId);
    setBanner(t.generated);
  });

  const create = useAction(async () => {
    setBanner(null);
    if (!title.trim()) return;
    await complianceApi.createTask(companyId, {
      title: title.trim(),
      service_category: "cac",
      due_date: dueDate.trim() || undefined,
    });
    setTitle("");
    setDueDate("");
    await inv.calendar(companyId);
    setBanner(t.created);
  });

  const update = useAction(async (taskId: string, status: string) => {
    setBanner(null);
    await complianceApi.updateTask(companyId, taskId, { status });
    await inv.calendar(companyId);
    setBanner(t.updated);
  });

  const summary = query.data;
  const tasks = (summary?.tasks ?? []).filter((item) => {
    if (filter === "overdue") return item.is_overdue && item.status !== "completed";
    if (filter === "completed") return item.status === "completed";
    if (filter === "open") return item.status !== "completed";
    return true;
  });

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      <Notice tone="info">{t.rule8Note}</Notice>
      {banner ? <Notice tone="success">{banner}</Notice> : null}
      {generate.error ? <Notice tone="danger">{generate.error}</Notice> : null}
      {create.error ? <Notice tone="danger">{create.error}</Notice> : null}
      {update.error ? <Notice tone="danger">{update.error}</Notice> : null}

      <QueryGate queries={[query]}>
        {summary ? (
          <>
            <View style={styles.badgeRow}>
              <Badge
                label={`${summary.overdue} overdue`}
                tone={summary.overdue > 0 ? "danger" : "neutral"}
              />
              <Badge label={`${summary.upcoming + summary.in_progress} open`} tone="accent" />
              <Badge label={`${summary.completed} completed`} tone="success" />
            </View>
            <Button
              label={t.generate}
              variant="secondary"
              busy={generate.pending}
              onPress={() => void generate.run()}
            />

            <Card>
              <Text bold accessibilityRole="header">
                {t.addTitle}
              </Text>
              <TextField label={t.taskTitle} value={title} onChangeText={setTitle} />
              <TextField
                label={t.dueDate}
                value={dueDate}
                onChangeText={setDueDate}
                autoCapitalize="none"
              />
              <Button
                label={t.addTask}
                disabled={!title.trim()}
                busy={create.pending}
                onPress={() => void create.run()}
              />
            </Card>

            <Chips<TaskFilter>
              label={t.title}
              value={filter}
              onChange={setFilter}
              options={[
                { value: "open", label: "Open" },
                { value: "overdue", label: "Overdue" },
                { value: "completed", label: "Completed" },
                { value: "all", label: "All" },
              ]}
            />

            {tasks.length === 0 ? (
              <Card>
                <Text tone="textMuted">{t.empty}</Text>
              </Card>
            ) : (
              tasks.map((task) => {
                const st = taskStatusMeta(task.status, task.is_overdue);
                return (
                  <Card key={task.id}>
                    <View style={styles.badgeRow}>
                      <Badge label={st.label} tone={st.tone} />
                      <Badge label={task.service_category.toUpperCase()} tone="neutral" />
                    </View>
                    <Text bold>{task.title}</Text>
                    {task.due_date ? (
                      <Text variant="footnote" tone="text2">
                        Due {formatShortDate(task.due_date)}
                      </Text>
                    ) : null}
                    {task.status !== "completed" ? (
                      <View style={styles.badgeRow}>
                        {task.status !== "in_progress" ? (
                          <Button
                            label={t.markInProgress}
                            variant="secondary"
                            busy={update.pending}
                            onPress={() => void update.run(task.id, "in_progress")}
                          />
                        ) : null}
                        <Button
                          label={t.markComplete}
                          busy={update.pending}
                          onPress={() => void update.run(task.id, "completed")}
                        />
                      </View>
                    ) : null}
                  </Card>
                );
              })
            )}
          </>
        ) : null}
      </QueryGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space[2],
  },
});
