import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useCompanyId } from "@/features/company/useCompanyId";
import {
  complianceApi,
  useAssistantMessages,
  useAssistantReport,
  useAssistantThreads,
  useInvalidateCompliance,
} from "@/lib/api/compliance";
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
import { TextField } from "@/ui/TextField";

const t = strings.cmp.assistant;

/** Sourced AI Compliance Officer (Spec 0022 mobile parity — separates verified facts from interpretation). */
export function AssistantScreen() {
  const companyId = useCompanyId();
  const threadsQ = useAssistantThreads(companyId);
  const reportQ = useAssistantReport(companyId);
  const inv = useInvalidateCompliance();

  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const activeThreadId = selectedThreadId ?? threadsQ.data?.[0]?.id ?? null;

  const messagesQ = useAssistantMessages(companyId, activeThreadId);

  const createThread = useAction(async () => {
    const th = await complianceApi.createThread(companyId, "Compliance question");
    setSelectedThreadId(th.id);
    await inv.assistant(companyId, th.id);
  });

  const sendMessage = useAction(async () => {
    const q = prompt.trim();
    if (!q) return;
    let tid = activeThreadId;
    if (!tid) {
      const th = await complianceApi.createThread(companyId, q.slice(0, 60));
      tid = th.id;
      setSelectedThreadId(tid);
    }
    setPrompt("");
    await complianceApi.sendMessage(companyId, tid, q);
    await inv.assistant(companyId, tid);
  });

  const report = reportQ.data;
  const messages = messagesQ.data ?? [];

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      <Notice tone="info">{report?.disclaimer || t.disclaimer}</Notice>
      {createThread.error ? <Notice tone="danger">{createThread.error}</Notice> : null}
      {sendMessage.error ? <Notice tone="danger">{sendMessage.error}</Notice> : null}

      <QueryGate queries={[threadsQ, reportQ]}>
        {report ? (
          <Card>
            <Text bold>{report.company_name}</Text>
            <Text variant="footnote" tone="text2">
              {t.summaryLine(report.applicable_count, report.overdue_tasks, report.open_tasks)}
            </Text>
          </Card>
        ) : null}

        <Card>
          <TextField
            label={t.promptLabel}
            value={prompt}
            onChangeText={setPrompt}
            placeholder={t.promptPlaceholder}
            multiline
          />
          <View style={styles.row}>
            <Button
              label={t.send}
              disabled={!prompt.trim()}
              busy={sendMessage.pending}
              onPress={() => void sendMessage.run()}
            />
            <Button
              label={t.newThread}
              variant="secondary"
              busy={createThread.pending}
              onPress={() => void createThread.run()}
            />
          </View>
        </Card>

        {messages.length === 0 ? (
          <Card>
            <Text variant="footnote" tone="textMuted">
              {t.empty}
            </Text>
          </Card>
        ) : (
          messages.map((msg) => (
            <Card key={msg.id}>
              <Badge
                label={msg.role === "user" ? "You" : "Compliance Officer"}
                tone={msg.role === "user" ? "neutral" : "accent"}
              />
              <Text>{msg.content}</Text>
              {msg.verified_facts?.length ? (
                <View style={styles.section}>
                  <Text variant="footnote" bold tone="accent">
                    {t.verifiedFacts}
                  </Text>
                  {msg.verified_facts.map((f, i) => (
                    <Text key={i} variant="footnote" tone="text2">
                      • {f}
                    </Text>
                  ))}
                </View>
              ) : null}
              {msg.interpretation ? (
                <View style={styles.section}>
                  <Text variant="footnote" bold tone="textMuted">
                    {t.interpretation}
                  </Text>
                  <Text variant="footnote" tone="text2">
                    {msg.interpretation}
                  </Text>
                </View>
              ) : null}
              {msg.uncertain_items?.length ? (
                <View style={styles.section}>
                  <Text variant="footnote" bold tone="dangerFg">
                    {t.uncertain}
                  </Text>
                  {msg.uncertain_items.map((u, i) => (
                    <Text key={i} variant="footnote" tone="text2">
                      • {u}
                    </Text>
                  ))}
                </View>
              ) : null}
              {msg.citations?.length ? (
                <View style={styles.section}>
                  <Text variant="caption" bold tone="textMuted">
                    {t.citations}
                  </Text>
                  {msg.citations.map((c, i) => (
                    <Text key={i} variant="caption" tone="textMuted">
                      • {c.authority_short_name}: {c.official_source_title} ({c.content_status})
                    </Text>
                  ))}
                </View>
              ) : null}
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
    gap: space[2],
  },
  section: {
    gap: space[1],
  },
});
