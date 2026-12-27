import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { money } from "@gullak/core/format";
import { useMoney } from "@gullak/core/hooks/useMoney";
import { flowLink, spendLink } from "@gullak/core/links";

import { ledgerRoute } from "@/components/ledger/links";
import { Bar, Button, Card, SectionHead, StackHeader } from "@/components/money/ui";
import { theme } from "@/theme";

export default function IncomeScreen() {
  const router = useRouter();
  const m = useMoney(6);
  const periods = m.summary?.periods ?? [];
  const now = periods[0];
  const sources = m.summary?.income_by_source ?? [];
  const max = sources[0]?.total ?? 1;
  const total = sources.reduce((sum, r) => sum + r.total, 0);
  const avgIncome = periods.length ? Math.round(periods.reduce((sum, p) => sum + p.income, 0) / periods.length) : 0;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.page}>
        <StackHeader title="Income" onBack={() => router.back()} />
        <Text style={styles.lead}>
          Everything that came in: salary, bonus, freelance, interest, dividends, rent. Transfers between your own
          accounts and money taken back out of savings are not income. Add money in from the ledger with a plus sign,
          like +85000 salary, then give it an Income category.
        </Text>

        {m.missingDefaults ? (
          <Card>
            <Text style={styles.banner}>
              Add Bonus, Interest earned, Dividends and Rental income to your categories, plus savings categories.
            </Text>
            <View style={styles.bannerAction}>
              <Button label="Add them" small onPress={() => void m.addDefaults()} />
            </View>
          </Card>
        ) : null}

        {now ? (
          <>
            <Pressable
              style={styles.strip}
              onPress={() => router.push(ledgerRoute(flowLink("income", now.period_start, now.period_end)))}
            >
              <Text style={styles.stripLabel}>Income · {now.label}</Text>
              <Text style={styles.bigValue}>{money(now.income)}</Text>
              <Text style={styles.stripHint}>
                avg {money(avgIncome)} over {periods.length} periods
              </Text>
            </Pressable>

            <View style={styles.grid}>
              <Pressable
                style={styles.cell}
                onPress={() => router.push(ledgerRoute(spendLink(now.period_start, now.period_end)))}
              >
                <Text style={styles.cellLabel}>Spent</Text>
                <Text style={styles.cellValue}>{money(now.spent)}</Text>
                <Text style={styles.cellHint}>excludes savings and transfers</Text>
              </Pressable>
              <Pressable
                style={styles.cell}
                onPress={() => router.push(ledgerRoute(flowLink("invest", now.period_start, now.period_end)))}
              >
                <Text style={styles.cellLabel}>Saved &amp; invested</Text>
                <Text style={styles.cellValue}>{money(now.invested)}</Text>
                <Text style={styles.cellHint}>
                  {now.invest_rate != null ? `${now.invest_rate}% of income` : "—"}
                </Text>
              </Pressable>
              <View style={styles.cell}>
                <Text style={styles.cellLabel}>Kept</Text>
                <Text style={[styles.cellValue, now.saved < 0 && styles.neg]}>{money(now.saved)}</Text>
                <Text style={styles.cellHint}>
                  {now.savings_rate != null ? `${now.savings_rate}% savings rate` : "income minus spending"}
                </Text>
              </View>
            </View>
          </>
        ) : null}

        {m.error ? <Text style={styles.error}>Could not load income: {m.error}</Text> : null}

        <Card>
          <SectionHead title="Where it came from" right="this period" />
          {!now || sources.length === 0 ? (
            <Text style={styles.empty}>No income recorded in this period yet.</Text>
          ) : (
            sources.map((row) => (
              <Pressable
                key={row.key}
                style={styles.source}
                onPress={() =>
                  router.push(
                    ledgerRoute(
                      flowLink(
                        "income",
                        now.period_start,
                        now.period_end,
                        row.key === "uncategorised" ? { view: "uncategorised" } : { category: row.key },
                      ),
                    ),
                  )
                }
              >
                <View style={styles.sourceTop}>
                  <Text style={styles.sourceLabel} numberOfLines={1}>
                    {row.label}
                  </Text>
                  <Text style={styles.sourceShare}>{total ? Math.round((row.total / total) * 100) : 0}%</Text>
                  <Text style={styles.sourceAmount}>{money(row.total)}</Text>
                </View>
                <Bar value={(row.total / max) * 100} />
              </Pressable>
            ))
          )}
        </Card>

        <Card>
          <SectionHead title="Period by period" right="kept = income − spent" />
          {periods.map((p, i) => (
            <View key={p.period_start} style={[styles.periodRow, i === 0 && styles.periodNow]}>
              <Text style={styles.periodLabel}>{p.label}</Text>
              <View style={styles.periodLine}>
                <Pressable
                  onPress={() => router.push(ledgerRoute(flowLink("income", p.period_start, p.period_end)))}
                >
                  <Text style={styles.periodFigure}>In {money(p.income)}</Text>
                </Pressable>
                <Pressable onPress={() => router.push(ledgerRoute(spendLink(p.period_start, p.period_end)))}>
                  <Text style={styles.periodFigure}>Spent {money(p.spent)}</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push(ledgerRoute(flowLink("invest", p.period_start, p.period_end)))}
                >
                  <Text style={styles.periodFigure}>Saved {money(p.invested)}</Text>
                </Pressable>
              </View>
              <View style={styles.periodLine}>
                <Text style={[styles.periodFigure, p.saved < 0 && styles.neg]}>Kept {money(p.saved)}</Text>
                <Text style={styles.periodFigure}>
                  {p.savings_rate != null ? `${p.savings_rate}% savings rate` : "— savings rate"}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.paper },
  page: { padding: 16, paddingBottom: 40 },
  lead: { marginTop: 6, fontSize: 13, color: theme.dim },
  banner: { fontSize: 13, color: theme.clayInk },
  bannerAction: { flexDirection: "row", marginTop: 10 },
  strip: {
    marginTop: 12,
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  stripLabel: { fontSize: 12, fontWeight: "600", color: theme.dim },
  bigValue: { marginTop: 2, fontSize: 28, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  stripHint: { fontSize: 12, color: theme.dim },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  cell: {
    width: "48%",
    padding: 12,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  cellLabel: { fontSize: 12, fontWeight: "600", color: theme.dim },
  cellValue: { marginTop: 2, fontSize: 17, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  cellHint: { marginTop: 2, fontSize: 11, color: theme.dim },
  neg: { color: theme.danger },
  error: { marginTop: 10, fontSize: 13, color: theme.danger },
  empty: { fontSize: 13, color: theme.dim },
  source: { paddingVertical: 7 },
  sourceTop: { flexDirection: "row", alignItems: "center", marginBottom: 5 },
  sourceLabel: { flex: 1, fontSize: 14, color: theme.ink, paddingRight: 8 },
  sourceShare: { width: 44, textAlign: "right", fontSize: 12, color: theme.dim, fontVariant: ["tabular-nums"] },
  sourceAmount: { width: 92, textAlign: "right", fontSize: 14, color: theme.ink, fontVariant: ["tabular-nums"] },
  periodRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.lineSoft },
  periodNow: { backgroundColor: theme.hover },
  periodLabel: { fontSize: 14, fontWeight: "700", color: theme.ink },
  periodLine: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 4 },
  periodFigure: { fontSize: 12, color: theme.ink2, fontVariant: ["tabular-nums"] },
});
