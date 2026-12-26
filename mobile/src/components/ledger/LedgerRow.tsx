import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Category, Txn } from "@gullak/core/api";
import { money } from "@gullak/core/format";

import CategorySheet from "@/components/ledger/CategorySheet";
import { theme } from "@/theme";

type Props = {
  transaction: Txn;
  categories: Category[];
  selecting: boolean;
  checked: boolean;
  onRecategorise: (id: string, categoryId: string) => void;
  onOpen: (id: string) => void;
  onSelect: (id: string) => void;
};

const TINT: Record<string, { bg: string; ink: string }> = {
  green: { bg: theme.greenSoft, ink: theme.greenInk },
  clay: { bg: theme.claySoft, ink: theme.clayInk },
  butter: { bg: theme.butterSoft, ink: theme.butterInk },
};

/** One ledger row: merchant, note, tags, category chip and the amount. Tap to open, or to tick in select mode. */
export default function LedgerRow({
  transaction,
  categories,
  selecting,
  checked,
  onRecategorise,
  onOpen,
  onSelect,
}: Props) {
  const [picking, setPicking] = useState(false);
  const incoming = transaction.direction === "credit";
  const category = categories.find((c) => c.id === transaction.category_id);
  const tint = TINT[category?.colour ?? ""] ?? TINT.green;

  return (
    <Pressable
      style={[styles.row, checked && styles.picked]}
      onPress={() => (selecting ? onSelect(transaction.id) : onOpen(transaction.id))}
    >
      {selecting ? (
        <View style={[styles.check, checked && styles.checkOn]}>
          <Text style={styles.checkMark}>{checked ? "✓" : ""}</Text>
        </View>
      ) : (
        <View style={[styles.tile, { backgroundColor: category ? tint.bg : theme.sunken }]}>
          <Text style={[styles.tileText, { color: category ? tint.ink : theme.dim }]}>
            {transaction.merchant.slice(0, 1).toUpperCase()}
          </Text>
        </View>
      )}

      <View style={styles.main}>
        <View style={styles.topLine}>
          <Text style={styles.merchant} numberOfLines={1}>
            {transaction.merchant}
          </Text>
          {transaction.needs_review ? <Text style={styles.flag}>needs review</Text> : null}
        </View>
        {transaction.note ? (
          <Text style={styles.note} numberOfLines={1}>
            {transaction.note}
          </Text>
        ) : null}
        <View style={styles.metaLine}>
          <Text
            style={[styles.chip, { backgroundColor: category ? tint.bg : theme.sunken, color: category ? tint.ink : theme.dim }]}
            onPress={() => setPicking(true)}
            suppressHighlighting
          >
            {category?.name ?? "Uncategorised"}
          </Text>
          {transaction.account_name ? <Text style={styles.account}>{transaction.account_name}</Text> : null}
          {(transaction.tags ?? []).map((tag) => (
            <Text key={tag} style={styles.tag}>
              #{tag}
            </Text>
          ))}
        </View>
      </View>

      <Text style={[styles.amount, incoming && styles.incoming]}>
        {incoming ? "+" : "−"}
        {money(transaction.amount)}
      </Text>

      <CategorySheet
        visible={picking}
        categories={categories}
        value={transaction.category_id ?? null}
        onPick={(categoryId) => onRecategorise(transaction.id, categoryId)}
        onClose={() => setPicking(false)}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: theme.lineSoft },
  picked: { backgroundColor: theme.greenSoft, borderRadius: theme.radiusSm },
  tile: { width: 34, height: 34, borderRadius: theme.radiusSm, alignItems: "center", justifyContent: "center" },
  tileText: { fontSize: 14, fontWeight: "700" },
  check: { width: 34, height: 34, borderRadius: theme.radiusSm, borderWidth: 1, borderColor: theme.line, alignItems: "center", justifyContent: "center", backgroundColor: theme.card },
  checkOn: { backgroundColor: theme.green, borderColor: theme.green },
  checkMark: { fontSize: 14, fontWeight: "700", color: theme.card },
  main: { flex: 1, gap: 2 },
  topLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  merchant: { flexShrink: 1, fontSize: 14, fontWeight: "600", color: theme.ink },
  flag: { fontSize: 10, fontWeight: "700", color: theme.clayInk },
  note: { fontSize: 12, color: theme.dim },
  metaLine: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 2 },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radiusSm, fontSize: 11, fontWeight: "600", overflow: "hidden" },
  account: { fontSize: 11, color: theme.dim },
  tag: { fontSize: 11, fontWeight: "600", color: theme.greenInk },
  amount: { fontSize: 14, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  incoming: { color: theme.green },
});
