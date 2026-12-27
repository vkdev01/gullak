import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ACCOUNT_TYPE_LABEL } from "@gullak/core/flows";
import { money } from "@gullak/core/format";
import { useMoney } from "@gullak/core/hooks/useMoney";
import { flowLink } from "@gullak/core/links";

import { ledgerRoute } from "@/components/ledger/links";
import AccountForm from "@/components/money/AccountForm";
import SavingsCard from "@/components/money/SavingsCard";
import { Button, Card, SectionHead, StackHeader } from "@/components/money/ui";
import { theme } from "@/theme";

const ORDER = ["epf", "ppf", "nps", "fd", "rd", "mutual_fund", "stocks", "gold", "other_investment"];

export default function SavingsScreen() {
  const router = useRouter();
  const m = useMoney(6);
  const now = m.summary?.periods[0];
  const totalValue = m.investments.reduce((sum, a) => sum + (a.value ?? a.balance), 0);
  const totalIn = m.investments.reduce((sum, a) => sum + a.balance, 0);
  const due = m.investments.reduce(
    (sum, a) => sum + Math.max((a.monthly_amount ?? 0) - (a.contributed_this_period ?? 0), 0),
    0,
  );
  const types = ORDER.filter((t) => m.investments.some((a) => a.type === t));

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <StackHeader title="Savings & investments" onBack={() => router.back()} />
        <Text style={styles.lead}>
          EPF, PPF, NPS, FDs, RDs, mutual funds, stocks and gold. Money moved here is saved, not spent: it never counts
          against a budget, and taking it back out is not income. Record what you put in; update the market value when
          you check your statement.
        </Text>

        {m.missingDefaults ? (
          <Card>
            <Text style={styles.banner}>
              Your categories predate savings tracking. Add “Savings &amp; investments” (SIP, FD, RD, PPF, EPF, NPS…)
              and more income sources, so an imported SIP debit is counted as saved rather than spent.
            </Text>
            <View style={styles.bannerAction}>
              <Button label="Add them" small onPress={() => void m.addDefaults()} />
            </View>
          </Card>
        ) : null}

        <Card>
          <Text style={styles.stripLabel}>Worth today</Text>
          <Text style={styles.bigValue}>{money(totalValue)}</Text>
          <Text style={styles.stripHint}>
            {totalValue !== totalIn
              ? `${totalValue >= totalIn ? "+" : ""}${money(totalValue - totalIn)} on ${money(totalIn)} put in`
              : `${m.investments.length} ${m.investments.length === 1 ? "account" : "accounts"}`}
          </Text>

          <View style={styles.grid}>
            {now ? (
              <Pressable
                style={styles.cell}
                onPress={() => router.push(ledgerRoute(flowLink("invest", now.period_start, now.period_end)))}
              >
                <Text style={styles.cellLabel}>Saved this period</Text>
                <Text style={styles.cellValue}>{money(now.invested)}</Text>
                <Text style={styles.cellHint}>
                  {now.invest_rate != null ? `${now.invest_rate}% of income` : "no income yet this period"}
                </Text>
              </Pressable>
            ) : null}
            <View style={styles.cell}>
              <Text style={styles.cellLabel}>Still due this period</Text>
              <Text style={[styles.cellValue, due > 0 && styles.neg]}>{money(due)}</Text>
              <Text style={styles.cellHint}>planned RD / SIP / PPF instalments</Text>
            </View>
            {now && now.withdrawn > 0 ? (
              <Pressable
                style={styles.cell}
                onPress={() => router.push(ledgerRoute(flowLink("withdraw", now.period_start, now.period_end)))}
              >
                <Text style={styles.cellLabel}>Taken out</Text>
                <Text style={styles.cellValue}>{money(now.withdrawn)}</Text>
                <Text style={styles.cellHint}>this period</Text>
              </Pressable>
            ) : null}
          </View>
        </Card>

        {m.error ? <Text style={styles.error}>Could not load: {m.error}</Text> : null}

        {!m.loading && m.investments.length === 0 ? (
          <Text style={styles.empty}>
            Nothing here yet. Add your EPF first: it is usually the largest, and it never shows up in a bank statement.
          </Text>
        ) : null}

        {types.map((type) => (
          <View key={type} style={styles.section}>
            <SectionHead
              title={ACCOUNT_TYPE_LABEL[type] ?? type}
              right={money(
                m.investments.filter((a) => a.type === type).reduce((sum, a) => sum + (a.value ?? a.balance), 0),
              )}
            />
            {m.investments
              .filter((a) => a.type === type)
              .map((account) => (
                <SavingsCard
                  key={`${account.id}-${account.balance}-${account.value}`}
                  account={account}
                  spendingAccounts={m.spending}
                  onChanged={() => void m.reload()}
                />
              ))}
          </View>
        ))}

        <AccountForm kind="investment" onCreated={() => void m.reload()} />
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
  stripLabel: { fontSize: 12, fontWeight: "600", color: theme.dim },
  bigValue: { marginTop: 2, fontSize: 28, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  stripHint: { fontSize: 12, color: theme.dim },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  cell: { width: "48%", padding: 10, borderRadius: theme.radiusSm, backgroundColor: theme.sunken },
  cellLabel: { fontSize: 12, fontWeight: "600", color: theme.dim },
  cellValue: { marginTop: 2, fontSize: 16, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  cellHint: { marginTop: 2, fontSize: 11, color: theme.dim },
  neg: { color: theme.danger },
  error: { marginTop: 10, fontSize: 13, color: theme.danger },
  empty: { marginTop: 14, fontSize: 13, color: theme.dim },
  section: { marginTop: 8 },
});
