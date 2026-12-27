import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ACCOUNT_TYPE_LABEL } from "@gullak/core/flows";
import { money } from "@gullak/core/format";
import { useMoney } from "@gullak/core/hooks/useMoney";

import { ledgerRoute } from "@/components/ledger/links";
import AccountForm from "@/components/money/AccountForm";
import RemoveAccount from "@/components/money/RemoveAccount";
import { Card, StackHeader } from "@/components/money/ui";
import { theme } from "@/theme";

export default function AccountsScreen() {
  const router = useRouter();
  const m = useMoney(1);
  const sum = m.summary;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <StackHeader title="Accounts" onBack={() => router.back()} />
        <Text style={styles.lead}>
          Bank accounts, cards, cash and wallets you spend from. Balances are the opening balance plus every row. Savings
          and investments live on their own page.
        </Text>

        {sum ? (
          <Card>
            <Text style={styles.stripLabel}>Net worth</Text>
            <Text style={[styles.bigValue, sum.net_worth < 0 && styles.neg]}>{money(sum.net_worth)}</Text>
            <Text style={styles.stripHint}>what you have, minus what you owe</Text>

            <View style={styles.stripGrid}>
              <View style={styles.stripCell}>
                <Text style={styles.stripLabel}>In the bank &amp; cash</Text>
                <Text style={styles.stripValue}>{money(sum.liquid)}</Text>
              </View>
              <Pressable style={styles.stripCell} onPress={() => router.push("/savings")}>
                <Text style={styles.stripLabel}>Savings &amp; investments</Text>
                <Text style={styles.stripValue}>{money(sum.investments)}</Text>
                <Text style={styles.stripLink}>open →</Text>
              </Pressable>
              <View style={styles.stripCell}>
                <Text style={styles.stripLabel}>Owed on cards</Text>
                <Text style={[styles.stripValue, sum.owed > 0 && styles.neg]}>{money(sum.owed)}</Text>
              </View>
            </View>
          </Card>
        ) : null}

        {m.error ? <Text style={styles.error}>Could not load accounts: {m.error}</Text> : null}

        {!m.loading && m.spending.length === 0 ? (
          <Text style={styles.empty}>
            No accounts yet. Add the bank account your salary lands in: every transaction in the ledger belongs to an
            account.
          </Text>
        ) : (
          m.spending.map((a) => (
            <View key={a.id} style={styles.row}>
              <Pressable style={styles.rowMain} onPress={() => router.push(ledgerRoute({ account: a.id, when: "all" }))}>
                <Text style={styles.name}>{a.name}</Text>
                <Text style={styles.meta}>
                  {ACCOUNT_TYPE_LABEL[a.type] ?? a.type}
                  {a.institution ? ` · ${a.institution}` : ""}
                  {a.masked_number ? ` · ${a.masked_number}` : ""}
                </Text>
              </Pressable>
              <Text style={[styles.balance, a.balance < 0 && styles.neg]}>{money(a.balance)}</Text>
              <RemoveAccount account={a} onDone={() => void m.reload()} />
            </View>
          ))
        )}

        <AccountForm kind="spending" onCreated={() => void m.reload()} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.paper },
  page: { padding: 16, paddingBottom: 40 },
  lead: { marginTop: 6, fontSize: 13, color: theme.dim },
  stripLabel: { fontSize: 12, fontWeight: "600", color: theme.dim },
  bigValue: { marginTop: 2, fontSize: 28, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  stripHint: { fontSize: 12, color: theme.dim },
  stripGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 12 },
  stripCell: { width: "47%", padding: 10, borderRadius: theme.radiusSm, backgroundColor: theme.sunken },
  stripValue: { marginTop: 2, fontSize: 16, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  stripLink: { marginTop: 2, fontSize: 11, fontWeight: "600", color: theme.green },
  neg: { color: theme.danger },
  error: { marginTop: 10, fontSize: 13, color: theme.danger },
  empty: { marginTop: 14, fontSize: 13, color: theme.dim },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
    padding: 12,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  rowMain: { flex: 1 },
  name: { fontSize: 15, fontWeight: "600", color: theme.ink },
  meta: { marginTop: 2, fontSize: 12, color: theme.dim },
  balance: { fontSize: 15, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
});
