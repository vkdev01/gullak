import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Category, ReviewRow } from "@gullak/core/api";
import type { Suggestion } from "@gullak/core/sarvam/capture";

import { theme } from "@/theme";

import CategoryPicker from "./CategoryPicker";
import ReviewRowItem from "./ReviewRowItem";

type Props = {
  rows: ReviewRow[];
  categories: Category[];
  selected: string[];
  suggestions: Record<string, Suggestion>;
  busy: boolean;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onAssign: (categoryId: string, ids?: string[]) => void;
  onDiscard: (id: string) => void;
};

export default function ReviewQueue({
  rows,
  categories,
  selected,
  suggestions,
  busy,
  onToggle,
  onToggleAll,
  onAssign,
  onDiscard,
}: Props) {
  const [bulkCategory, setBulkCategory] = useState("");

  if (rows.length === 0) {
    return (
      <View style={styles.panel}>
        <Text style={styles.empty}>
          Nothing to review. The queue fills up when a statement has an unfamiliar merchant, or when you add entries by
          voice on the ledger.
        </Text>
      </View>
    );
  }

  const allSelected = selected.length === rows.length && rows.length > 0;

  return (
    <View style={styles.panel}>
      <View style={styles.head}>
        <Text style={styles.headTitle}>Waiting for you</Text>
        <Text style={styles.headCount}>
          {rows.length} {rows.length === 1 ? "row" : "rows"}
        </Text>
      </View>

      <View style={styles.bulk}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: allSelected }}
          accessibilityLabel="Select all"
          onPress={onToggleAll}
          style={styles.bulkTop}
        >
          <View style={[styles.check, allSelected && styles.checkOn]}>
            {allSelected ? <Text style={styles.checkMark}>✓</Text> : null}
          </View>
          <Text style={styles.bulkLabel}>{selected.length > 0 ? `${selected.length} selected` : "Select all"}</Text>
        </Pressable>

        <View style={styles.bulkRow}>
          <CategoryPicker
            categories={categories}
            value={bulkCategory}
            title="Category for the selected rows"
            emptyLabel="Category for the selected rows…"
            onChange={setBulkCategory}
          />
          <Pressable
            accessibilityRole="button"
            disabled={!bulkCategory || selected.length === 0 || busy}
            onPress={() => {
              onAssign(bulkCategory);
              setBulkCategory("");
            }}
            style={[styles.apply, (!bulkCategory || selected.length === 0 || busy) && styles.disabled]}
          >
            <Text style={styles.applyText}>Apply to {selected.length}</Text>
          </Pressable>
        </View>
      </View>

      {rows.map((row) => (
        <ReviewRowItem
          key={row.id}
          row={row}
          categories={categories}
          suggestion={suggestions[row.id]}
          selected={selected.includes(row.id)}
          busy={busy}
          onToggle={onToggle}
          onAssign={onAssign}
          onDiscard={onDiscard}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginTop: 16,
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  empty: { fontSize: 14, color: theme.ink2, lineHeight: 20 },
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  headTitle: { fontSize: 17, fontWeight: "700", color: theme.ink },
  headCount: { fontSize: 13, color: theme.dim },
  bulk: {
    marginTop: 12,
    padding: 12,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.sunken,
  },
  bulkTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  bulkLabel: { fontSize: 13, fontWeight: "600", color: theme.ink2 },
  bulkRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  check: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  checkOn: { borderColor: theme.green, backgroundColor: theme.green },
  checkMark: { fontSize: 12, fontWeight: "700", color: theme.card },
  apply: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  applyText: { fontSize: 13, fontWeight: "600", color: theme.card },
  disabled: { opacity: 0.45 },
});
