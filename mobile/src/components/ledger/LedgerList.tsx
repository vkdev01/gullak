import { StyleSheet, Text, View } from "react-native";

import type { Category, Txn } from "@gullak/core/api";
import { dayLabel, money } from "@gullak/core/format";
import type { LedgerView } from "@gullak/core/hooks/useLedger";

import LedgerRow from "@/components/ledger/LedgerRow";
import { theme } from "@/theme";

type Props = {
  days: [string, Txn[]][];
  categories: Category[];
  view: LedgerView;
  hasAny: boolean;
  loading: boolean;
  total: number;
  out: number;
  income: number;
  selecting: boolean;
  selected: Set<string>;
  onRecategorise: (id: string, categoryId: string) => void;
  onOpen: (id: string) => void;
  onSelect: (id: string) => void;
};

const EMPTY: Record<LedgerView, { title: string; body: string }> = {
  all: {
    title: "Nothing in this period",
    body: "Add a transaction above, step to another month, or import a statement.",
  },
  review: {
    title: "Nothing needs a look",
    body: "Every imported row was categorised with confidence. Rows land here when the importer meets a merchant it does not recognise.",
  },
  uncategorised: {
    title: "Everything has a category",
    body: "No row is sitting without one. Uncategorised entries show up here after an import the importer could not place.",
  },
};

export default function LedgerList({
  days,
  categories,
  view,
  hasAny,
  loading,
  total,
  out,
  income,
  selecting,
  selected,
  onRecategorise,
  onOpen,
  onSelect,
}: Props) {
  if (loading && days.length === 0) {
    return <Text style={styles.loading}>Loading the ledger…</Text>;
  }

  if (days.length === 0) {
    const copy = EMPTY[view];
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>{hasAny && view === "all" ? "Nothing matches those filters" : copy.title}</Text>
        <Text style={styles.emptyBody}>
          {hasAny && view === "all" ? "Try clearing the search or picking a different account." : copy.body}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {days.map(([date, list]) => {
        const net = list.reduce((acc, t) => acc + (t.direction === "credit" ? t.amount : -t.amount), 0);
        const count = list.length;
        return (
          <View key={date} style={styles.day}>
            <View style={styles.dayHead}>
              <Text style={styles.dayLabel}>{dayLabel(date)}</Text>
              <Text style={styles.dayCount}>
                {count} {count === 1 ? "entry" : "entries"}
              </Text>
              <Text style={styles.dayNet}>{money(net)}</Text>
            </View>
            {list.map((t) => (
              <LedgerRow
                key={t.id}
                transaction={t}
                categories={categories}
                selecting={selecting}
                checked={selected.has(t.id)}
                onRecategorise={onRecategorise}
                onOpen={onOpen}
                onSelect={onSelect}
              />
            ))}
          </View>
        );
      })}

      <View style={styles.count}>
        <Text style={styles.countText}>
          {total} {total === 1 ? "entry" : "entries"}
        </Text>
        <Text style={styles.countText}>
          out {money(out)} · in {money(income)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 12 },
  loading: { marginTop: 20, fontSize: 13, color: theme.dim },
  empty: {
    marginTop: 16,
    padding: 18,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: theme.ink },
  emptyBody: { marginTop: 6, fontSize: 13, color: theme.dim },
  day: { marginTop: 10, padding: 10, borderRadius: theme.radius, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line },
  dayHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6 },
  dayLabel: { fontSize: 13, fontWeight: "700", color: theme.ink },
  dayCount: { flex: 1, fontSize: 12, color: theme.dim },
  dayNet: { fontSize: 12, fontWeight: "600", color: theme.ink2, fontVariant: ["tabular-nums"] },
  count: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
  countText: { fontSize: 12, color: theme.dim, fontVariant: ["tabular-nums"] },
});
