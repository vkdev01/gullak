import { StyleSheet, Text, View } from "react-native";

import { monthLabelFromKey, shortDate } from "@gullak/core/format";
import type { DateRange } from "@gullak/core/hooks/useLedger";

import { theme } from "@/theme";

type Props = {
  month: string;
  allTime: boolean;
  range: DateRange | null;
  isCurrentMonth: boolean;
  onStep: (delta: number) => void;
  onThisMonth: () => void;
  onToggleAllTime: () => void;
  onClearRange: () => void;
};

function rangeLabel(range: DateRange) {
  return range.start === range.end ? shortDate(range.start) : `${shortDate(range.start)} – ${shortDate(range.end)}`;
}

/** Which window the ledger is showing: a month you can step through, a linked range, or all time. */
export default function PeriodNav({
  month,
  allTime,
  range,
  isCurrentMonth,
  onStep,
  onThisMonth,
  onToggleAllTime,
  onClearRange,
}: Props) {
  return (
    <View style={styles.nav}>
      <View style={styles.stepper}>
        <Text onPress={() => onStep(-1)} style={styles.stepBtn} suppressHighlighting accessibilityLabel="Previous month">
          ‹
        </Text>
        <Text style={styles.stepLabel} numberOfLines={1}>
          {range ? rangeLabel(range) : allTime ? "All time" : monthLabelFromKey(month)}
        </Text>
        <Text
          onPress={() => onStep(1)}
          style={[styles.stepBtn, isCurrentMonth && styles.stepOff]}
          suppressHighlighting
          accessibilityLabel="Next month"
        >
          ›
        </Text>
      </View>

      {range ? (
        <Text onPress={onClearRange} style={[styles.jump, styles.jumpOn]}>
          Linked dates ×
        </Text>
      ) : null}

      {!isCurrentMonth && !allTime && !range ? (
        <Text onPress={onThisMonth} style={styles.jump}>
          This month
        </Text>
      ) : null}

      <Text onPress={onToggleAllTime} style={[styles.jump, allTime && styles.jumpOn]}>
        All time
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 12 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 6, paddingVertical: 4, borderRadius: theme.radiusSm, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, },
  stepBtn: { paddingHorizontal: 8, paddingVertical: 2, fontSize: 20, lineHeight: 22, fontWeight: "600", color: theme.green, overflow: "hidden", },
  stepOff: { opacity: 0.35 },
  stepLabel: { fontSize: 13, fontWeight: "700", color: theme.ink },
  jump: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: theme.radiusSm, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, color: theme.ink2, fontSize: 12, fontWeight: "600", overflow: "hidden", },
  jumpOn: { borderColor: theme.green, backgroundColor: theme.greenSoft, color: theme.greenInk },
});
