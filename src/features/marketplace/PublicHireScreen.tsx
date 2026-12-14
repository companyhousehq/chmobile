import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { econApi, usePublicListings } from "@/lib/api/economics";
import { formatNgnMinor } from "@/lib/economics";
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
import { TextField } from "@/ui/TextField";

const t = strings.econ.publicHire;

type IntentKey = "start_business" | "help_with_company";

/** Public / pre-auth Start a business & Get help flow (Spec 0030 Mobile AC-M1–AC-M3). */
export function PublicHireScreen() {
  const params = useLocalSearchParams<{ intent?: string }>();
  const [intent, setIntent] = useState<IntentKey>(
    params.intent === "help_with_company" ? "help_with_company" : "start_business",
  );
  const listingsQ = usePublicListings();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [proposedName, setProposedName] = useState("");
  const [regId, setRegId] = useState("");
  const [description, setDescription] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [pendingOtpRequestId, setPendingOtpRequestId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [done, setDone] = useState(false);

  const submit = useAction(async () => {
    const listings = listingsQ.data ?? [];
    const first = listings.find((l) => selectedIds.includes(l.id));
    const res = await econApi.createPublicRequest({
      intent,
      service_category_key: first?.professional_category || "cac_agent",
      listing_ids: selectedIds,
      description: description.trim(),
      proposed_name: intent === "start_business" ? proposedName.trim() : "",
      entity_type_intent: intent === "start_business" ? "company" : "",
      registration_authority: intent === "help_with_company" ? "CAC" : "",
      registration_identifier: intent === "help_with_company" ? regId.trim() : "",
      entity_type: intent === "help_with_company" ? "company" : "",
      requester_name: fullName.trim(),
      requester_email: email.trim(),
      requester_phone: phone.trim(),
    });
    if (res.requires_otp) {
      setPendingOtpRequestId(res.request.id);
    } else {
      setDone(true);
    }
  });

  const verifyOtp = useAction(async () => {
    if (!pendingOtpRequestId) return;
    await econApi.verifyPublicOtp(pendingOtpRequestId, otpCode.trim());
    setPendingOtpRequestId(null);
    setDone(true);
  });

  const listings = listingsQ.data ?? [];

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  return (
    <Screen edges={["bottom"]}>
      <Stack.Screen options={{ title: t.title }} />
      <IndependenceNotice />
      {submit.error ? <Notice tone="danger">{submit.error}</Notice> : null}
      {verifyOtp.error ? <Notice tone="danger">{verifyOtp.error}</Notice> : null}

      {done ? (
        <Notice tone="success">{t.sentSuccess}</Notice>
      ) : pendingOtpRequestId ? (
        <Card>
          <Text bold>{t.otpTitle}</Text>
          <TextField
            label={t.otpTitle}
            value={otpCode}
            onChangeText={setOtpCode}
            keyboardType="number-pad"
          />
          <Button
            label={t.verifyOtp}
            disabled={otpCode.trim().length !== 6}
            busy={verifyOtp.pending}
            onPress={() => void verifyOtp.run()}
          />
        </Card>
      ) : (
        <>
          <Chips<IntentKey>
            label={t.title}
            value={intent}
            onChange={setIntent}
            options={[
              { value: "start_business", label: t.startBusiness },
              { value: "help_with_company", label: t.getHelp },
            ]}
          />
          <Text variant="footnote" tone="textMuted">
            {t.selectHint} ({selectedIds.length}/3)
          </Text>

          <QueryGate queries={[listingsQ]}>
            {listings.map((item) => {
              const on = selectedIds.includes(item.id);
              return (
                <Card key={item.id}>
                  <View style={styles.row}>
                    <Text bold>{item.title}</Text>
                    <Badge label="Verified agent" tone="success" />
                  </View>
                  <Text variant="footnote" tone="text2">
                    {item.provider_name} · Professional:{" "}
                    {formatNgnMinor(item.professional_fee_minor)} · Est. statutory:{" "}
                    {formatNgnMinor(item.estimated_statutory_fee_minor)}
                  </Text>
                  <Button
                    label={on ? "Selected" : "Select agent"}
                    variant={on ? "primary" : "secondary"}
                    onPress={() => toggle(item.id)}
                  />
                </Card>
              );
            })}
          </QueryGate>

          <Card>
            {intent === "start_business" ? (
              <TextField
                label={t.proposedName}
                value={proposedName}
                onChangeText={setProposedName}
              />
            ) : (
              <TextField
                label={t.regNumber}
                value={regId}
                onChangeText={setRegId}
                autoCapitalize="characters"
              />
            )}
            <TextField
              label={t.description}
              value={description}
              onChangeText={setDescription}
              multiline
            />
            <TextField label={t.fullName} value={fullName} onChangeText={setFullName} />
            <TextField
              label={t.email}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextField
              label={t.phone}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <Button
              label={t.submit}
              disabled={
                selectedIds.length === 0 || !description.trim() || !fullName.trim() || !email.trim()
              }
              busy={submit.pending}
              onPress={() => void submit.run()}
            />
          </Card>
        </>
      )}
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
