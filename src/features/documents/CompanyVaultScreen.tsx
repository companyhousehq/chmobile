import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useCompanyId } from "@/features/company/useCompanyId";
import { useCompanyVault } from "@/lib/api/economics";
import { formatShortDate } from "@/lib/compliance";
import { strings } from "@/strings";
import { space } from "@/theme/tokens";
import { Badge } from "@/ui/Badge";
import { Card } from "@/ui/Card";
import { Notice } from "@/ui/Notice";
import { QueryGate } from "@/ui/QueryGate";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

const t = strings.econ.vault;

/** Company Document Vault v2 & Secure Sharing overview (Spec 0027 mobile parity). */
export function CompanyVaultScreen() {
  const companyId = useCompanyId();
  const query = useCompanyVault(companyId);
  const data = query.data;

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      <Notice tone="info">{t.rule2Note}</Notice>
      <QueryGate queries={[query]}>
        {data ? (
          <>
            <View style={styles.row}>
              <Badge label={`${data.sharing.active_guest_links} guest links`} tone="accent" />
              <Badge label={`${data.sharing.active_data_rooms} data rooms`} tone="info" />
              <Badge
                label={`${data.sharing.active_practice_shares} practice shares`}
                tone="neutral"
              />
            </View>

            {data.folders.length > 0 ? (
              <>
                <Text variant="footnote" bold tone="textMuted" accessibilityRole="header">
                  {t.foldersHeading}
                </Text>
                {data.folders.map((f) => (
                  <Card key={f.id}>
                    <View style={styles.row}>
                      <Text bold>{f.name}</Text>
                      <Badge
                        label={`${f.document_count} files`}
                        tone={f.shared ? "accent" : "neutral"}
                      />
                    </View>
                  </Card>
                ))}
              </>
            ) : null}

            <Text variant="footnote" bold tone="textMuted" accessibilityRole="header">
              {t.documentsHeading}
            </Text>
            {data.docs.length === 0 ? (
              <Card>
                <Text variant="footnote" tone="textMuted">
                  {t.noDocs}
                </Text>
              </Card>
            ) : (
              data.docs.map((doc) => (
                <Card key={doc.id}>
                  <View style={styles.row}>
                    <Text bold>{doc.title}</Text>
                    <Badge
                      label={doc.status}
                      tone={doc.status === "verified" ? "success" : "neutral"}
                    />
                  </View>
                  <Text variant="caption" tone="textMuted">
                    {doc.document_type_name || "Corporate record"} ·{" "}
                    {formatShortDate(doc.created_at)}
                  </Text>
                </Card>
              ))
            )}
          </>
        ) : null}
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
