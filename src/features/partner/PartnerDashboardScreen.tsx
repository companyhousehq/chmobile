import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useWorkspaceId } from "@/features/workspace/useWorkspaceId";
import { econApi, useInvalidateEcon, usePartnerDashboard } from "@/lib/api/economics";
import { formatBpsPercent, formatNgnMinor, isValidNuban } from "@/lib/economics";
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

const t = strings.econ.partner;

/** Partner Network dashboard, NUBAN account verification, commissions & wholesale seats (Specs 0024/0033 mobile parity). */
export function PartnerDashboardScreen() {
  const workspaceId = useWorkspaceId();
  const query = usePartnerDashboard(workspaceId);
  const inv = useInvalidateEcon();

  const [bankCode, setBankCode] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [banner, setBanner] = useState<string | null>(null);

  const enroll = useAction(async () => {
    setBanner(null);
    await econApi.enrollPartner(workspaceId);
    await inv.partner(workspaceId);
    setBanner(t.enrolledMsg);
  });

  const resolveBank = useAction(async () => {
    setBanner(null);
    const res = await econApi.resolvePayoutBank(workspaceId, bankCode.trim(), accountNumber.trim());
    setAccountName(res.account_name);
    setBanner(`Verified account holder: ${res.account_name}`);
  });

  const savePayout = useAction(async () => {
    setBanner(null);
    await econApi.savePayoutProfile(workspaceId, {
      bank_code: bankCode.trim(),
      bank_name: bankName.trim() || bankCode.trim(),
      account_number: accountNumber.trim(),
      account_name: accountName.trim(),
      tax_entity_type: "corporate",
    });
    await inv.partner(workspaceId);
    setBanner(t.payoutSaved);
  });

  const data = query.data;
  const profile = data?.profile;

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      <Notice tone="info">{t.freeNotice}</Notice>
      {banner ? <Notice tone="success">{banner}</Notice> : null}
      {enroll.error ? <Notice tone="danger">{enroll.error}</Notice> : null}
      {resolveBank.error ? <Notice tone="danger">{resolveBank.error}</Notice> : null}
      {savePayout.error ? <Notice tone="danger">{savePayout.error}</Notice> : null}

      <QueryGate queries={[query]}>
        {data ? (
          !data.enrolled || !profile ? (
            <Card>
              <Text bold>{t.title}</Text>
              <Text variant="footnote" tone="text2">
                {t.hint}
              </Text>
              <Button label={t.enrollBtn} busy={enroll.pending} onPress={() => void enroll.run()} />
            </Card>
          ) : (
            <>
              <Card>
                <View style={styles.row}>
                  <Text bold>{profile.tier_display_name}</Text>
                  <Badge
                    label={`${formatBpsPercent(profile.commission_rate_bps)} commission`}
                    tone="accent"
                  />
                </View>
                <Text variant="footnote" tone="text2">
                  Partner code: {profile.partner_code} · Active paying companies:{" "}
                  {profile.active_paying_companies}
                </Text>
                <Text variant="footnote" tone="text2">
                  Available payout: {formatNgnMinor(data.available_payout_minor)} · Cooling-off:{" "}
                  {formatNgnMinor(data.pending_cooling_off_minor)} · Paid:{" "}
                  {formatNgnMinor(data.total_paid_minor)}
                </Text>
              </Card>

              <Card>
                <Text bold accessibilityRole="header">
                  {t.payoutHeading}
                </Text>
                {profile.payout_account_number ? (
                  <Text variant="footnote" tone="text2">
                    Current: {profile.payout_bank_name} · {profile.payout_account_number} (
                    {profile.payout_account_name})
                  </Text>
                ) : null}
                <TextField label={t.bankCode} value={bankCode} onChangeText={setBankCode} />
                <TextField label={t.bankName} value={bankName} onChangeText={setBankName} />
                <TextField
                  label={t.accountNumber}
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                  keyboardType="number-pad"
                />
                {accountName ? (
                  <Text variant="footnote" tone="accent">
                    Account name: {accountName}
                  </Text>
                ) : null}
                <View style={styles.row}>
                  <Button
                    label={t.verifyAccount}
                    variant="secondary"
                    disabled={!bankCode.trim() || !isValidNuban(accountNumber)}
                    busy={resolveBank.pending}
                    onPress={() => void resolveBank.run()}
                  />
                  <Button
                    label={t.savePayout}
                    disabled={
                      !bankCode.trim() || !isValidNuban(accountNumber) || !accountName.trim()
                    }
                    busy={savePayout.pending}
                    onPress={() => void savePayout.run()}
                  />
                </View>
              </Card>

              <Text variant="footnote" bold tone="textMuted" accessibilityRole="header">
                {t.commissionsHeading}
              </Text>
              {(data.commissions ?? []).length === 0 ? (
                <Card>
                  <Text variant="footnote" tone="textMuted">
                    {t.noCommissions}
                  </Text>
                </Card>
              ) : (
                data.commissions.map((c) => (
                  <Card key={c.id}>
                    <View style={styles.row}>
                      <Text bold>{c.company_name || "Attributed company"}</Text>
                      <Badge label={c.status} tone={c.status === "paid" ? "success" : "accent"} />
                    </View>
                    <Text variant="footnote" tone="text2">
                      Net payout: {formatNgnMinor(c.net_payout_minor)} (gross{" "}
                      {formatNgnMinor(c.commission_amount_minor)} at{" "}
                      {formatBpsPercent(c.commission_rate_bps)})
                    </Text>
                  </Card>
                ))
              )}

              {(data.wholesale_seats ?? []).length > 0 ? (
                <>
                  <Text variant="footnote" bold tone="textMuted" accessibilityRole="header">
                    {t.seatsHeading}
                  </Text>
                  {data.wholesale_seats.map((seat) => (
                    <Card key={seat.id}>
                      <View style={styles.row}>
                        <Text bold>{seat.code}</Text>
                        <Badge label={seat.status} tone="accent" />
                      </View>
                      <Text variant="footnote" tone="text2">
                        Plan: {seat.plan_code} · Wholesale:{" "}
                        {formatNgnMinor(seat.wholesale_price_minor)} · Cap:{" "}
                        {formatNgnMinor(seat.list_price_cap_minor)}
                      </Text>
                    </Card>
                  ))}
                </>
              ) : null}
            </>
          )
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
