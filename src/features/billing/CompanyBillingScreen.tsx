import { Stack } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useCompanyId } from "@/features/company/useCompanyId";
import { econApi, useCompanyBilling, useInvalidateEcon } from "@/lib/api/economics";
import { formatShortDate } from "@/lib/compliance";
import { formatNgnMinor, normalizeWholesaleCode } from "@/lib/economics";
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

const t = strings.econ.billing;

/** Company billing, entitlements, invoices & wholesale Year-1 seat redemption (Specs 0023/0032 mobile parity). */
export function CompanyBillingScreen() {
  const companyId = useCompanyId();
  const query = useCompanyBilling(companyId);
  const inv = useInvalidateEcon();

  const [seatCode, setSeatCode] = useState("");
  const [banner, setBanner] = useState<string | null>(null);

  const redeem = useAction(async () => {
    setBanner(null);
    const code = normalizeWholesaleCode(seatCode);
    if (!code) return;
    await econApi.redeemWholesaleSeat(companyId, code);
    setSeatCode("");
    await inv.billing(companyId);
    setBanner(t.redeemed);
  });

  const subscribe = useAction(async (planCode: string) => {
    setBanner(null);
    const res = await econApi.subscribeCompany(companyId, {
      plan_code: planCode,
      billing_cycle: "annual",
    });
    await inv.billing(companyId);
    if (res.invoice?.id) {
      const ck = await econApi.checkoutInvoice(companyId, res.invoice.id);
      if (ck.checkout_url) {
        await Linking.openURL(ck.checkout_url);
      }
    }
  });

  const payInvoice = useAction(async (invoiceId: string) => {
    const ck = await econApi.checkoutInvoice(companyId, invoiceId);
    if (ck.checkout_url) {
      await Linking.openURL(ck.checkout_url);
    }
  });

  const cancel = useAction(async () => {
    await econApi.cancelSubscription(companyId);
    await inv.billing(companyId);
  });

  const data = query.data;
  const ent = data?.entitlements;

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      <Notice tone="info">{t.freeNotice}</Notice>
      {banner ? <Notice tone="success">{banner}</Notice> : null}
      {redeem.error ? <Notice tone="danger">{redeem.error}</Notice> : null}
      {subscribe.error ? <Notice tone="danger">{subscribe.error}</Notice> : null}
      {payInvoice.error ? <Notice tone="danger">{payInvoice.error}</Notice> : null}
      {cancel.error ? <Notice tone="danger">{cancel.error}</Notice> : null}

      <QueryGate queries={[query]}>
        {data && ent ? (
          <>
            <Card>
              <View style={styles.row}>
                <Text bold>{ent.plan_name}</Text>
                <Badge
                  label={ent.subscription_status}
                  tone={ent.is_free ? "neutral" : ent.in_grace_period ? "warning" : "success"}
                />
              </View>
              <Text variant="footnote" tone="text2">
                Users: {ent.usage.active_users} / {ent.max_users} · AI messages:{" "}
                {ent.usage.ai_messages_used} / {ent.ai_messages_per_month}
              </Text>
              <Text variant="footnote" tone="text2">
                Storage: {Math.round(ent.usage.storage_used_bytes / (1024 * 1024))} MB /{" "}
                {ent.storage_quota_mb} MB
              </Text>
              {data.subscription && !data.subscription.cancel_at_period_end ? (
                <Button
                  label={t.cancelRenewal}
                  variant="secondary"
                  busy={cancel.pending}
                  onPress={() => void cancel.run()}
                />
              ) : null}
            </Card>

            <Card>
              <Text bold accessibilityRole="header">
                {t.redeemHeading}
              </Text>
              <TextField
                label={t.redeemLabel}
                value={seatCode}
                onChangeText={setSeatCode}
                autoCapitalize="characters"
              />
              <Button
                label={t.redeemBtn}
                disabled={!seatCode.trim()}
                busy={redeem.pending}
                onPress={() => void redeem.run()}
              />
            </Card>

            <Text variant="footnote" bold tone="textMuted" accessibilityRole="header">
              {t.plansHeading}
            </Text>
            {(data.available_plans ?? [])
              .filter((p) => !p.is_free && !p.is_custom_pricing)
              .map((plan) => (
                <Card key={plan.id}>
                  <View style={styles.row}>
                    <Text bold>{plan.name}</Text>
                    <Badge label={`${formatNgnMinor(plan.annual_price_minor)}/yr`} tone="accent" />
                  </View>
                  <Text variant="footnote" tone="text2">
                    {plan.description}
                  </Text>
                  <Text variant="caption" tone="textMuted">
                    Up to {plan.max_users} users · {plan.storage_quota_mb} MB vault ·{" "}
                    {plan.ai_messages_per_month} AI msgs/mo
                  </Text>
                  <Button
                    label={t.subscribeAnnual}
                    variant="secondary"
                    busy={subscribe.pending}
                    onPress={() => void subscribe.run(plan.plan_code)}
                  />
                </Card>
              ))}

            <Text variant="footnote" bold tone="textMuted" accessibilityRole="header">
              {t.invoicesHeading}
            </Text>
            {(data.invoices ?? []).length === 0 ? (
              <Card>
                <Text variant="footnote" tone="textMuted">
                  {t.noInvoices}
                </Text>
              </Card>
            ) : (
              data.invoices.map((invItem) => (
                <Card key={invItem.id}>
                  <View style={styles.row}>
                    <Text bold>{invItem.invoice_number}</Text>
                    <Badge
                      label={invItem.status}
                      tone={invItem.status === "paid" ? "success" : "warning"}
                    />
                  </View>
                  <Text variant="footnote" tone="text2">
                    Total: {formatNgnMinor(invItem.total_minor)} · Platform:{" "}
                    {formatNgnMinor(invItem.platform_fee_minor)} · Statutory:{" "}
                    {formatNgnMinor(invItem.statutory_fee_minor)}
                  </Text>
                  <Text variant="caption" tone="textMuted">
                    Due {formatShortDate(invItem.due_at)}
                  </Text>
                  {invItem.status === "open" ? (
                    <Button
                      label={t.payInvoice}
                      busy={payInvoice.pending}
                      onPress={() => void payInvoice.run(invItem.id)}
                    />
                  ) : null}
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
