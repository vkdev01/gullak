import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { api, type Dashboard, type GroupRow } from "@gullak/core/api";
import { money } from "@gullak/core/format";
import { spendLink } from "@gullak/core/links";

import { ledgerRoute } from "@/components/ledger/links";
import { Bar, Card, SectionHead } from "@/components/money/ui";
import { theme } from "@/theme";

const SHOWN = 7;

export default function WhereItWent({ data }: { data: Dashboard }) {
  const router = useRouter();
  const [rows, setRows] = useState<GroupRow[] | null>(null);

  useEffect(() => {
    api
      .group("category", data.period_start, data.period_end)
      .then((r) => setRows([...r].sort((a, b) => b.total - a.total)))
      .catch(() => setRows([]));
  }, [data.period_start, data.period_end]);

  const total = rows?.reduce((sum, r) => sum + r.total, 0) ?? 0;
  const top = rows?.slice(0, SHOWN) ?? [];
  const rest = rows?.slice(SHOWN) ?? [];
  const restTotal = rest.reduce((sum, r) => sum + r.total, 0);
  const max = top[0]?.total ?? 1;
  const period = spendLink(data.period_start, data.period_end);

  return (
    <Card>
      <SectionHead
        title="Where it went"
        right={`${money(total)} across ${rows?.length ?? 0} categories →`}
        onRight={() => router.push(ledgerRoute(period))}
      />

      {rows === null ? (
        <Text style={styles.empty}>Loading…</Text>
      ) : rows.length === 0 ? (
        <Text style={styles.empty}>No spending in this period yet.</Text>
      ) : (
        <>
          {top.map((row) => {
            const uncategorised = row.key === "uncategorised";
            const route = ledgerRoute({
              ...period,
              ...(uncategorised ? { view: "uncategorised" } : { category: row.key }),
            });
            return (
              <Pressable key={row.key} style={styles.row} onPress={() => router.push(route)}>
                <View style={styles.rowTop}>
                  <Text style={styles.label} numberOfLines={1}>
                    {row.label}
                  </Text>
                  <Text style={styles.share}>{total ? Math.round((row.total / total) * 100) : 0}%</Text>
                  <Text style={styles.amount}>{money(row.total)}</Text>
                </View>
                <Bar value={(row.total / max) * 100} />
              </Pressable>
            );
          })}

          {rest.length > 0 ? (
            <Pressable style={styles.rest} onPress={() => router.push(ledgerRoute(period))}>
              <Text style={styles.restLabel}>
                {rest.length} more {rest.length === 1 ? "category" : "categories"}
              </Text>
              <Text style={styles.amount}>{money(restTotal)}</Text>
            </Pressable>
          ) : null}
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: theme.dim },
  row: { paddingVertical: 7 },
  rowTop: { flexDirection: "row", alignItems: "center", marginBottom: 5 },
  label: { flex: 1, fontSize: 14, color: theme.ink, paddingRight: 8 },
  share: { width: 44, textAlign: "right", fontSize: 12, color: theme.dim, fontVariant: ["tabular-nums"] },
  amount: { width: 92, textAlign: "right", fontSize: 14, color: theme.ink, fontVariant: ["tabular-nums"] },
  rest: { flexDirection: "row", justifyContent: "space-between", marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: theme.lineSoft },
  restLabel: { fontSize: 13, color: theme.dim },
});
