import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useWorkspaceId } from "@/features/workspace/useWorkspaceId";
import {
  econApi,
  useInvalidateEcon,
  useProviderClientInquiries,
  useProviderListings,
  useProviderQuotes,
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

const t = strings.econ.marketplace;

type ProviderTab = "listings" | "quotes" | "inquiries";

/** Provider marketplace listings, company quotes & Spec 0030 public inquiries (mobile parity). */
export function ProviderMarketplaceScreen() {
  const workspaceId = useWorkspaceId();
  const listingsQ = useProviderListings(workspaceId);
  const quotesQ = useProviderQuotes(workspaceId);
  const inquiriesQ = useProviderClientInquiries(workspaceId);
  const inv = useInvalidateEcon();

  const [tab, setTab] = useState<ProviderTab>("listings");
  const [banner, setBanner] = useState<string | null>(null);

  const toggleActive = useAction(async (listingId: string, active: boolean) => {
    setBanner(null);
    await econApi.toggleProviderListing(workspaceId, listingId, active);
    await inv.providerMarketplace(workspaceId);
    setBanner(active ? "Listing resumed." : "Listing paused.");
  });

  const listings = listingsQ.data?.items ?? [];
  const quotes = quotesQ.data ?? [];
  const inquiries = inquiriesQ.data ?? [];

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.providerTitle }} />
      <Notice tone="info">{t.rule8Notice}</Notice>
      {banner ? <Notice tone="success">{banner}</Notice> : null}
      {toggleActive.error ? <Notice tone="danger">{toggleActive.error}</Notice> : null}

      <Chips<ProviderTab>
        label={t.providerTitle}
        value={tab}
        onChange={setTab}
        options={[
          { value: "listings", label: `Listings (${listings.length})` },
          { value: "quotes", label: `Company quotes (${quotes.length})` },
          { value: "inquiries", label: `Public inquiries (${inquiries.length})` },
        ]}
      />

      <QueryGate queries={[listingsQ, quotesQ, inquiriesQ]}>
        {tab === "listings"
          ? listings.map((item) => (
              <Card key={item.id}>
                <View style={styles.row}>
                  <Text bold>{item.title}</Text>
                  <Badge
                    label={item.suspended_at ? "Suspended" : item.active ? "Active" : "Paused"}
                    tone={item.suspended_at ? "danger" : item.active ? "success" : "neutral"}
                  />
                </View>
                <Text variant="footnote" tone="text2">
                  Professional: {formatNgnMinor(item.professional_fee_minor)} · Est. statutory:{" "}
                  {formatNgnMinor(item.estimated_statutory_fee_minor)} · Audience:{" "}
                  {item.audience ?? "companies"}
                </Text>
                {!item.suspended_at ? (
                  <Button
                    label={item.active ? t.pauseListing : t.resumeListing}
                    variant="secondary"
                    busy={toggleActive.pending}
                    onPress={() => void toggleActive.run(item.id, !item.active)}
                  />
                ) : null}
              </Card>
            ))
          : tab === "quotes"
            ? quotes.map((q) => (
                <Card key={q.id}>
                  <View style={styles.row}>
                    <Text bold>{q.listing_title || "Quote request"}</Text>
                    <Badge label={q.status} tone={q.status === "accepted" ? "success" : "accent"} />
                  </View>
                  <Text variant="footnote" tone="text2">
                    {q.scope_notes}
                  </Text>
                  <Text variant="caption" tone="textMuted">
                    Professional: {formatNgnMinor(q.quoted_professional_fee_minor)} · Est.
                    statutory: {formatNgnMinor(q.quoted_statutory_fee_minor)}
                  </Text>
                </Card>
              ))
            : inquiries.map((inq) => (
                <Card key={inq.target_id}>
                  <View style={styles.row}>
                    <Text bold>
                      {inq.requester_first_name} — {inq.intent.replaceAll("_", " ")}
                    </Text>
                    <Badge label={inq.quote_status || inq.target_status} tone="accent" />
                  </View>
                  <Text variant="footnote" tone="text2">
                    {inq.description}
                  </Text>
                  <Text variant="caption" tone="textMuted">
                    {inq.quote_id
                      ? `Quoted: ${formatNgnMinor(inq.quote_professional_fee_minor)} + ${formatNgnMinor(inq.quote_statutory_fee_minor)} statutory`
                      : "Contact details hidden until client accepts a quote"}
                  </Text>
                </Card>
              ))}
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
