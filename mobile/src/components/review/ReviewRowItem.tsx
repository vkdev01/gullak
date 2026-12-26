import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import type { Category, ReviewRow } from "@gullak/core/api";
import { money, shortDate } from "@gullak/core/format";
import type { Suggestion } from "@gullak/core/sarvam/capture";

import { theme } from "@/theme";

import CategoryPicker from "./CategoryPicker";

type Props = {
  row: ReviewRow;
  categories: Category[];
  suggestion?: Suggestion;
  selected: boolean;
  busy: boolean;
  onToggle: (id: string) => void;
  onAssign: (categoryId: string, ids?: string[]) => void;
  onDiscard: (id: string) => void;
};

export default function ReviewRowItem({
  row,
  categories,
  suggestion,
  selected,
  busy,
  onToggle,
  onAssign,
  onDiscard,
}: Props) {
  // A stored category wins; otherwise the model's proposal, then the importer's.
  const proposed = row.category_id ?? suggestion?.categoryId ?? row.suggested_category_id ?? "";

  const confirmDiscard = () =>
    Alert.alert("Delete from the ledger?", `${row.merchant} — ${money(row.amount)}`, [
      { text: "Keep", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => onDiscard(row.id) },
    ]);

  return (
    <View style={[styles.card, selected && styles.cardOn]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected }}
          accessibilityLabel={`Select ${row.merchant}`}
          onPress={() => onToggle(row.id)}
          style={[styles.check, selected && styles.checkOn]}
        >
          {selected ? <Text style={styles.checkMark}>✓</Text> : null}
        </Pressable>

        <View style={styles.main}>
          <Text style={styles.merchant} numberOfLines={1}>
            {row.merchant}
          </Text>
          <Text style={styles.note} numberOfLines={2}>
            {row.note || "no description"}
          </Text>
          <Text style={styles.meta}>
            {shortDate(row.occurred_at)}
            {row.account_name ? ` · ${row.account_name}` : ""}
          </Text>
        </View>

        <Text style={[styles.amount, row.direction === "credit" && styles.amountCredit]}>
          {row.direction === "credit" ? "+" : "−"}
          {money(row.amount)}
        </Text>
      </View>

      <View style={styles.pickRow}>
        <CategoryPicker
          categories={categories}
          value={proposed}
          title={`Category for ${row.merchant}`}
          emptyLabel="Uncategorised"
          onChange={(id) => {
            if (id) onAssign(id, [row.id]);
          }}
        />
        {suggestion ? (
          <Text style={styles.badge}>Sarvam {Math.round(suggestion.confidence * 100)}%</Text>
        ) : proposed ? (
          <Text style={styles.badge}>suggested</Text>
        ) : (
          <Text style={styles.badgeMuted}>nothing proposed</Text>
        )}
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Confirm ${row.merchant}`}
          disabled={!proposed || busy}
          onPress={() => onAssign(proposed, [row.id])}
          style={[styles.confirm, (!proposed || busy) && styles.disabled]}
        >
          <Text style={styles.confirmText}>Confirm</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Discard ${row.merchant}`}
          disabled={busy}
          onPress={confirmDiscard}
          style={[styles.discard, busy && styles.disabled]}
        >
          <Text style={styles.discardText}>Discard</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 10,
    padding: 12,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  cardOn: { borderColor: theme.green, backgroundColor: theme.hover },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  check: {
    width: 22,
    height: 22,
    marginTop: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  checkOn: { borderColor: theme.green, backgroundColor: theme.green },
  checkMark: { fontSize: 13, fontWeight: "700", color: theme.card },
  main: { flex: 1 },
  merchant: { fontSize: 15, fontWeight: "600", color: theme.ink },
  note: { marginTop: 2, fontSize: 13, color: theme.ink2 },
  meta: { marginTop: 2, fontSize: 12, color: theme.dim },
  amount: { fontSize: 15, fontWeight: "700", color: theme.ink },
  amountCredit: { color: theme.green },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: "600",
    color: theme.greenInk,
    backgroundColor: theme.greenSoft,
    overflow: "hidden",
  },
  badgeMuted: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: "600",
    color: theme.clayInk,
    backgroundColor: theme.claySoft,
    overflow: "hidden",
  },
  actions: { flexDirection: "row", gap: 8, marginTop: 10 },
  confirm: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  confirmText: { fontSize: 13, fontWeight: "600", color: theme.card },
  discard: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  discardText: { fontSize: 13, fontWeight: "600", color: theme.danger },
  disabled: { opacity: 0.45 },
});
