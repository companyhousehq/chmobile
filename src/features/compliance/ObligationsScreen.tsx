import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useCompanyId } from "@/features/company/useCompanyId";
import {
  complianceApi,
  useCompanyObligations,
  useInvalidateCompliance,
} from "@/lib/api/compliance";
import { obligationStatusMeta } from "@/lib/compliance";
import { useAction } from "@/lib/useAction";
import { strings } from "@/strings";
import { space } from "@/theme/tokens";
import { Badge } from "@/ui/Badge";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Chips } from "@/ui/Chips";
import { IndependenceNotice } from "@/ui/IndependenceNotice";
import { Notice } from "@/ui/Notice";
import { QueryGate } from "@/ui/QueryGate";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

const t = strings.cmp.obligations;

type FilterKey = "all" | "applicable" | "conditional" | "pending";

/** Company obligations mapped from the Nigerian Regulatory Knowledge Base (Spec 0020 mobile parity). */
export function ObligationsScreen() {
  const companyId = useCompanyId();
  const query = useCompanyObligations(companyId);
  const inv = useInvalidateCompliance();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [banner, setBanner] = useState<string | null>(null);

  const evaluate = useAction(async () => {
    setBanner(null);
    await complianceApi.evaluateObligations(companyId);
    await inv.obligations(companyId);
    setBanner(t.evaluated);
  });

  const summary = query.data;
  const items = (summary?.items ?? []).filter((o) =>
    filter === "all" ? true : o.effective_status === filter,
  );

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      <Notice tone="info">{t.rule7Note}</Notice>
      <IndependenceNotice />
      {banner ? <Notice tone="success">{banner}</Notice> : null}
      {evaluate.error ? <Notice tone="danger">{evaluate.error}</Notice> : null}

      <QueryGate queries={[query]}>
        {summary ? (
          <>
            <View style={styles.badgeRow}>
              <Badge label={t.applicable(summary.applicable_count)} tone="accent" />
              <Badge label={t.conditional(summary.conditional_count)} tone="warning" />
              <Badge label={t.pending(summary.pending_count)} tone="neutral" />
            </View>
            <Button
              label={t.evaluate}
              variant="secondary"
              busy={evaluate.pending}
              onPress={() => void evaluate.run()}
            />
            <Chips<FilterKey>
              label={t.title}
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All" },
                { value: "applicable", label: "Applicable" },
                { value: "conditional", label: "Conditional" },
                { value: "pending", label: "Pending" },
              ]}
            />
            {items.length === 0 ? (
              <Card>
                <Text bold>{t.empty}</Text>
                <Text variant="footnote" tone="textMuted">
                  {t.emptyBody}
                </Text>
              </Card>
            ) : (
              items.map((item) => {
                const st = obligationStatusMeta(item.effective_status);
                const verified = item.content_status === "verified";
                return (
                  <Card key={item.id}>
                    <View style={styles.badgeRow}>
                      <Badge label={st.label} tone={st.tone} />
                      <Badge label={item.authority_short_name} tone="neutral" />
                      <Badge
                        label={verified ? t.verifiedBadge : t.unverifiedBadge}
                        tone={verified ? "success" : "warning"}
                      />
                    </View>
                    <Text bold>{item.title}</Text>
                    <Text variant="footnote" tone="text2">
                      {item.summary}
                    </Text>
                    <Text variant="caption" tone="textMuted">
                      {item.filing_frequency} · {item.deadline_summary}
                    </Text>
                    <Text variant="caption" tone="textMuted">
                      Source: {item.official_source_title} ({item.legislation_reference})
                    </Text>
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
