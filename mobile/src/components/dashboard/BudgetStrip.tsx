import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Dashboard } from "@gullak/core/api";
import { money } from "@gullak/core/format";
import { spendLink } from "@gullak/core/links";

import { ledgerRoute } from "@/components/ledger/links";
import { Card, PaceBar, SectionHead } from "@/components/money/ui";
import { theme } from "@/theme";

const TONE: Record<string, string> = { on_track: theme.green, at_risk: theme.clay, over: theme.danger };

export default function BudgetStrip({ data }: { data: Dashboard }) {
  const router = useRouter();

  return (
    <Card>
      <SectionHead title="Budgets" right="Manage →" onRight={() => router.push("/budgets")} />

      {data.budgets.length === 0 ? (
        <Text style={styles.empty}>
          No budgets yet. Set one per category and this row becomes a pace board — where the marker is time elapsed,
          the fill is money spent.
        </Text>
      ) : (
        data.budgets.slice(0, 6).map((budget) => (
          <Pressable
            key={budget.id}
            style={styles.budget}
            onPress={() =>
              router.push(
                ledgerRoute(
                  spendLink(budget.period_start, budget.period_end, budget.category_id ? { category: budget.category_id } : {}),
                ),
              )
            }
          >
            <View style={styles.top}>
              <Text style={styles.name} numberOfLines={1}>
                {budget.name}
              </Text>
              <Text style={styles.pct}>{budget.used_pct}%</Text>
            </View>
            <Text style={styles.left}>{money(Math.max(budget.remaining, 0))} left</Text>
            <PaceBar
              usedPct={budget.used_pct}
              elapsedPct={budget.elapsed_pct}
              tone={TONE[budget.status] ?? theme.green}
            />
            <View style={styles.foot}>
              <Text style={styles.footText}>{money(budget.spent)} spent</Text>
              <Text style={styles.footText}>{budget.elapsed_pct}% elapsed</Text>
            </View>
          </Pressable>
        ))
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: theme.dim },
  budget: { paddingVertical: 9 },
  top: { flexDirection: "row", justifyContent: "space-between" },
  name: { flex: 1, fontSize: 14, fontWeight: "600", color: theme.ink, paddingRight: 8 },
  pct: { fontSize: 13, fontWeight: "600", color: theme.ink2, fontVariant: ["tabular-nums"] },
  left: { marginTop: 2, marginBottom: 6, fontSize: 13, color: theme.ink2, fontVariant: ["tabular-nums"] },
  foot: { flexDirection: "row", justifyContent: "space-between", marginTop: 5 },
  footText: { fontSize: 12, color: theme.dim, fontVariant: ["tabular-nums"] },
});
