import { StyleSheet, View } from "react-native";
import { strings } from "@/strings";
import { useTheme } from "@/theme/ThemeProvider";
import { radius, space } from "@/theme/tokens";
import { Text } from "./Text";

/**
 * Rule 8: shown on sign-in and the start screens; `claim` adds the web's claim
 * wording for screens that show claim or verification state (0011 AC13).
 */
export function IndependenceNotice({ claim }: { claim?: boolean }) {
  const { c } = useTheme();
  return (
    <View
      accessibilityRole="text"
      style={[styles.box, { backgroundColor: c.infoBg, borderColor: c.infoLine }]}
    >
      <Text variant="footnote" style={{ color: c.infoFg }}>
        {claim ? strings.auth.claimIndependence : strings.auth.independence}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: radius.md, padding: space[3] },
});
