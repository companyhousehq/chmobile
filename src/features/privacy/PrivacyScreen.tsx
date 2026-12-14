import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  complianceApi,
  useClosureStatus,
  useInvalidateCompliance,
  usePrivacyExports,
} from "@/lib/api/compliance";
import { exportStatusTone, formatShortDate } from "@/lib/compliance";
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

const t = strings.cmp.privacy;

/** NDPA user data rights: data export & account closure (Spec 0018 mobile parity). */
export function PrivacyScreen() {
  const exportsQ = usePrivacyExports();
  const closureQ = useClosureStatus();
  const inv = useInvalidateCompliance();

  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [banner, setBanner] = useState<string | null>(null);

  const requestExport = useAction(async () => {
    setBanner(null);
    await complianceApi.requestExport();
    await inv.privacy();
    setBanner(t.exportQueued);
  });

  const requestClosure = useAction(async () => {
    setBanner(null);
    const pw = password;
    setPassword("");
    await complianceApi.requestClosure(pw, reason);
    await inv.privacy();
    setBanner(t.closureRequested);
  });

  const cancelClosure = useAction(async () => {
    setBanner(null);
    await complianceApi.cancelClosure();
    await inv.privacy();
    setBanner(t.closureCancelled);
  });

  const exports = exportsQ.data ?? [];
  const closure = closureQ.data;

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      <Notice tone="info">{t.notice}</Notice>
      {banner ? <Notice tone="success">{banner}</Notice> : null}
      {requestExport.error ? <Notice tone="danger">{requestExport.error}</Notice> : null}
      {requestClosure.error ? <Notice tone="danger">{requestClosure.error}</Notice> : null}
      {cancelClosure.error ? <Notice tone="danger">{cancelClosure.error}</Notice> : null}

      <QueryGate queries={[exportsQ, closureQ]}>
        <Card>
          <Text bold accessibilityRole="header">
            {t.exportsHeading}
          </Text>
          {exports.length === 0 ? (
            <Text variant="footnote" tone="textMuted">
              {t.noExports}
            </Text>
          ) : (
            exports.map((ex) => (
              <View key={ex.id} style={styles.row}>
                <Badge label={ex.status} tone={exportStatusTone(ex.status)} />
                <Text variant="footnote" tone="text2">
                  {formatShortDate(ex.created_at)}
                </Text>
              </View>
            ))
          )}
          <Button
            label={t.requestExport}
            variant="secondary"
            busy={requestExport.pending}
            onPress={() => void requestExport.run()}
          />
        </Card>

        {closure ? (
          <Card>
            <Text bold accessibilityRole="header">
              {t.closureHeading}
            </Text>
            {closure.closure_scheduled_for ? (
              <>
                <Notice tone="warning">
                  {t.scheduled(formatShortDate(closure.closure_scheduled_for))}
                </Notice>
                <Button
                  label={t.cancelClosure}
                  variant="secondary"
                  busy={cancelClosure.pending}
                  onPress={() => void cancelClosure.run()}
                />
              </>
            ) : closure.blockers.length > 0 ? (
              <>
                <Text variant="footnote" tone="text2">
                  {t.closureBlocked}
                </Text>
                {closure.blockers.map((b, idx) => (
                  <Text key={`${b.kind}-${idx}`} variant="footnote" tone="dangerFg">
                    • {b.target_name}: {b.message}
                  </Text>
                ))}
              </>
            ) : (
              <>
                <TextField
                  label={t.passwordLabel}
                  value={password}
                  onChangeText={setPassword}
                  password
                  autoCapitalize="none"
                />
                <TextField label={t.reasonLabel} value={reason} onChangeText={setReason} />
                <Button
                  label={t.requestClosure}
                  variant="secondary"
                  destructive
                  busy={requestClosure.pending}
                  disabled={!password}
                  onPress={() => void requestClosure.run()}
                />
              </>
            )}
          </Card>
        ) : null}
      </QueryGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[2],
  },
});
