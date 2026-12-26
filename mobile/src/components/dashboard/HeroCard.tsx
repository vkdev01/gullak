import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Dashboard } from "@gullak/core/api";
import { money } from "@gullak/core/format";
import { flowLink, spendLink } from "@gullak/core/links";

import { ledgerRoute } from "@/components/ledger/links";
import { PaceBar } from "@/components/money/ui";
import { theme } from "@/theme";

type Line = { label: string; value: number; route?: string; first?: boolean };

export default function HeroCard({ data }: { data: Dashboard }) {
  const router = useRouter();
  // The API plans against last period's income until salary lands, so rebuild that base from the identity.
  const base =
    data.free_to_spend + data.spent + data.invested + data.committed + data.savings_due + data.budgeted_remaining;
  const planned = data.income === 0 && base > 0;
  const noIncome = data.income === 0 && base <= 0;
  const spentPct = base > 0 ? Math.min((data.spent / base) * 100, 100) : 0;
  const elapsed = Math.min(data.elapsed_pct, 100);
  const ahead = spentPct > elapsed + 5;

  const period = { from: data.period_start, to: data.period_end };
  const lines: Line[] = [
    {
      label: planned ? "Expected income" : "Income",
      value: base,
      first: true,
      route: planned ? undefined : ledgerRoute(flowLink("income", period.from, period.to)),
    },
    { label: "Spent so far", value: -data.spent, route: ledgerRoute(spendLink(period.from, period.to)) },
    {
      label: "Saved & invested",
      value: -data.invested,
      route: data.invested ? ledgerRoute(flowLink("invest", period.from, period.to)) : undefined,
    },
    { label: "Bills still due", value: -data.committed },
    { label: "Savings still due", value: -data.savings_due, route: data.savings_due ? "/savings" : undefined },
    { label: "Left in budgets", value: -data.budgeted_remaining, route: data.budgeted_remaining ? "/budgets" : undefined },
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>Free to spend</Text>
      <Text style={[styles.value, !noIncome && data.free_to_spend < 0 && styles.neg]}>
        {noIncome ? "—" : money(data.free_to_spend)}
      </Text>

      {noIncome ? (
        <Text style={styles.sub}>
          No income recorded for this period yet.{" "}
          <Text style={styles.link} onPress={() => router.push("/income")}>
            Add your salary
          </Text>{" "}
          and this fills in.
        </Text>
      ) : (
        <Text style={styles.sub}>
          {planned ? "Planned against last period's income until salary lands" : `${data.days_left} days left in the period`}
        </Text>
      )}

      <View style={styles.pace}>
        <PaceBar usedPct={spentPct} elapsedPct={elapsed} tone={ahead ? theme.clay : theme.green} />
        <View style={styles.paceRow}>
          <Text style={styles.paceText}>{Math.round(spentPct)}% of income spent</Text>
          <Text style={styles.paceText}>{Math.round(elapsed)}% of the period gone</Text>
        </View>
      </View>

      <View style={styles.calc}>
        {lines.map(({ label, value, route, first }) => {
          const figure = value === 0 && !first ? "—" : money(value);
          return (
            <View key={label} style={styles.calcRow}>
              <Text style={styles.calcLabel}>{label}</Text>
              {route ? (
                <Pressable onPress={() => router.push(route)} hitSlop={6}>
                  <Text style={[styles.calcValue, styles.calcLink]}>{figure}</Text>
                </Pressable>
              ) : (
                <Text style={styles.calcValue}>{figure}</Text>
              )}
            </View>
          );
        })}
        <View style={[styles.calcRow, styles.calcTotal]}>
          <Text style={styles.calcTotalLabel}>Free to spend</Text>
          <Text style={[styles.calcValue, styles.calcTotalLabel]}>{money(data.free_to_spend)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    padding: 16,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  kicker: { fontSize: 12, fontWeight: "600", color: theme.dim },
  value: { marginTop: 4, fontSize: 34, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  neg: { color: theme.danger },
  sub: { marginTop: 4, fontSize: 13, color: theme.dim },
  link: { color: theme.green, fontWeight: "600" },
  pace: { marginTop: 14 },
  paceRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  paceText: { fontSize: 12, color: theme.dim },
  calc: { marginTop: 16, borderTopWidth: 1, borderTopColor: theme.lineSoft, paddingTop: 10 },
  calcRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 5 },
  calcLabel: { fontSize: 14, color: theme.ink2 },
  calcValue: { fontSize: 14, color: theme.ink, fontVariant: ["tabular-nums"] },
  calcLink: { color: theme.green, fontWeight: "600" },
  calcTotal: { marginTop: 4, borderTopWidth: 1, borderTopColor: theme.lineSoft, paddingTop: 8 },
  calcTotalLabel: { fontSize: 15, fontWeight: "700", color: theme.ink },
});
