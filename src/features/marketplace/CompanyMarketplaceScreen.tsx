import { Stack, useRouter, type Href } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useCompanyId } from "@/features/company/useCompanyId";
import {
  econApi,
  useCompanyMarketplaceQuotes,
  useDirectoryListings,
  useInvalidateEcon,
} from "@/lib/api/economics";
import { formatNgnMinor } from "@/lib/economics";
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

const t = strings.econ.marketplace;

type TabKey = "directory" | "quotes";

/** Company compliance marketplace & explicit engagement wiring (Specs 0025/0034 mobile parity). */
export function CompanyMarketplaceScreen() {
  const companyId = useCompanyId();
  const router = useRouter();
  const listingsQ = useDirectoryListings();
  const quotesQ = useCompanyMarketplaceQuotes(companyId);
  const inv = useInvalidateEcon();

  const [tab, setTab] = useState<TabKey>("directory");
  const [scopeNotes, setScopeNotes] = useState("");
  const [banner, setBanner] = useState<string | null>(null);

  const reqQuote = useAction(async (listingId: string) => {
    setBanner(null);
    await econApi.requestCompanyQuote(
      companyId,
      listingId,
      scopeNotes.trim() || "Compliance service quote request",
    );
    setScopeNotes("");
    await inv.companyMarketplace(companyId);
    setTab("quotes");
    setBanner("Quote request sent.");
  });

  const acceptQuote = useAction(async (quoteId: string) => {
    setBanner(null);
    await econApi.acceptCompanyQuote(companyId, quoteId);
    await inv.companyMarketplace(companyId);
    setBanner("Quote accepted. Authorize this agent before starting the engagement.");
  });

  const startEng = useAction(async (quoteId: string) => {
    setBanner(null);
    await econApi.startMarketplaceEngagement(companyId, quoteId);
    await inv.companyMarketplace(companyId);
    setBanner("Engagement started.");
  });

  const listings = listingsQ.data ?? [];
  const quotes = quotesQ.data ?? [];

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.companyTitle }} />
      <Notice tone="info">{t.rule8Notice}</Notice>
      {banner ? <Notice tone="success">{banner}</Notice> : null}
      {reqQuote.error ? <Notice tone="danger">{reqQuote.error}</Notice> : null}
      {acceptQuote.error ? <Notice tone="danger">{acceptQuote.error}</Notice> : null}
      {startEng.error ? <Notice tone="danger">{startEng.error}</Notice> : null}

      <Chips<TabKey>
        label={t.companyTitle}
        value={tab}
        onChange={setTab}
        options={[
          { value: "directory", label: `Directory (${listings.length})` },
          { value: "quotes", label: `My quotes (${quotes.length})` },
        ]}
      />

      <QueryGate queries={[listingsQ, quotesQ]}>
        {tab === "directory" ? (
          <>
            <Card>
              <TextField label={t.scopePrompt} value={scopeNotes} onChangeText={setScopeNotes} />
            </Card>
            {listings.map((item) => (
              <Card key={item.id}>
                <View style={styles.row}>
                  <Text bold>{item.title}</Text>
                  {item.provider_verification_status === "verified" ? (
                    <Badge label="Verified" tone="success" />
                  ) : null}
                </View>
                <Text variant="footnote" tone="text2">
                  {item.provider_name} · ~{item.turnaround_days} days
                </Text>
                <Text variant="footnote" tone="text2">
                  Professional fee: {formatNgnMinor(item.professional_fee_minor)} · Est. statutory:{" "}
                  {formatNgnMinor(item.estimated_statutory_fee_minor)}
                </Text>
                <Button
                  label={t.requestQuote}
                  variant="secondary"
                  busy={reqQuote.pending}
                  onPress={() => void reqQuote.run(item.id)}
                />
              </Card>
            ))}
          </>
        ) : (
          quotes.map((q) => (
            <Card key={q.id}>
              <View style={styles.row}>
                <Text bold>{q.provider_name || q.listing_title}</Text>
                <Badge
                  label={q.status}
                  tone={
                    q.status === "accepted"
                      ? "success"
                      : q.status === "quoted"
                        ? "accent"
                        : "neutral"
                  }
                />
              </View>
              <Text variant="footnote" tone="text2">
                Professional: {formatNgnMinor(q.quoted_professional_fee_minor)} · Est. statutory:{" "}
                {formatNgnMinor(q.quoted_statutory_fee_minor)}
              </Text>
              {q.status === "quoted" ? (
                <Button
                  label={t.acceptQuote}
                  busy={acceptQuote.pending}
                  onPress={() => void acceptQuote.run(q.id)}
                />
              ) : null}
              {q.status === "accepted" && !q.engagement_id ? (
                q.has_active_authorization ? (
                  <Button
                    label={t.startEngagement}
                    busy={startEng.pending}
                    onPress={() => void startEng.run(q.id)}
                  />
                ) : (
                  <Button
                    label={t.authorizeFirst}
                    variant="secondary"
                    onPress={() => router.push(`/c/${companyId}/access/grant` as Href)}
                  />
                )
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
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[2],
  },
});
