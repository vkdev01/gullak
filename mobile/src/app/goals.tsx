import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { money, parseRupees } from "@gullak/core/format";
import { useGoals } from "@gullak/core/hooks/useGoals";

import { Bar, Button, Card, Field, SectionHead, StackHeader } from "@/components/money/ui";
import { theme } from "@/theme";

export default function GoalsScreen() {
  const router = useRouter();
  const { goals, create, contribute, remove, undoLast, loading, error } = useGoals();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [monthly, setMonthly] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<void>) {
    setActionError(null);
    try {
      await work();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setConfirmId(null);
    }
  }

  async function submit() {
    const targetPaise = parseRupees(target);
    if (!name.trim() || !targetPaise) return;
    setBusy(true);
    try {
      await create({
        name: name.trim(),
        target: targetPaise,
        monthly_target: monthly ? parseRupees(monthly) : null,
      });
      setName("");
      setTarget("");
      setMonthly("");
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <StackHeader title="Goals" onBack={() => router.back()} />
        <Text style={styles.lead}>
          A goal is a target with a date. The projection comes from the monthly amount you commit to, not from hope —
          miss a month and the finish line moves.
        </Text>

        {error ? <Text style={styles.error}>Could not load goals: {error}</Text> : null}
        {actionError ? <Text style={styles.error}>{actionError}</Text> : null}

        {loading ? <Text style={styles.loading}>Loading…</Text> : null}
        {!loading && goals.length === 0 ? (
          <Text style={styles.empty}>No goals yet. Start with an emergency fund.</Text>
        ) : null}

        {goals.map((goal) => (
          <Card key={goal.id}>
            <View style={styles.top}>
              <View style={styles.topText}>
                <Text style={styles.name}>{goal.name}</Text>
                <Text style={styles.sub}>
                  {money(goal.contributed)} of {money(goal.target)} · {goal.progress_pct}%
                </Text>
              </View>
              <Text style={styles.projection}>
                {goal.projected_finish ? `on pace for ${goal.projected_finish}` : "set a monthly amount for a date"}
              </Text>
            </View>

            <View style={styles.barWrap}>
              <Bar value={Math.min(goal.progress_pct, 100)} />
            </View>

            <View style={styles.actions}>
              {[100000, 500000].map((amount) => (
                <Button
                  key={amount}
                  label={`+ ${money(amount)}`}
                  variant="ghost"
                  small
                  onPress={() => void run(() => contribute(goal.id, amount))}
                />
              ))}
              {goal.contributed > 0 ? (
                <Button label="Undo last" variant="ghost" small onPress={() => void run(() => undoLast(goal.id))} />
              ) : null}
              {confirmId === goal.id ? (
                <>
                  <Button label="Yes, delete goal" small onPress={() => void run(() => remove(goal.id))} />
                  <Button label="Keep" variant="ghost" small onPress={() => setConfirmId(null)} />
                </>
              ) : (
                <Button label="Delete" variant="ghost" small onPress={() => setConfirmId(goal.id)} />
              )}
            </View>
          </Card>
        ))}

        <Card>
          <SectionHead title="New goal" />
          <Field label="Name" value={name} onChangeText={setName} placeholder="Goa trip" placeholderTextColor={theme.dim} />
          <Field
            label="Target (₹)"
            value={target}
            onChangeText={setTarget}
            keyboardType="decimal-pad"
            placeholderTextColor={theme.dim}
          />
          <Field
            label="Monthly (₹)"
            value={monthly}
            onChangeText={setMonthly}
            keyboardType="decimal-pad"
            placeholder="optional"
            placeholderTextColor={theme.dim}
          />
          <View style={styles.submitRow}>
            <Button
              label={busy ? "Saving…" : "Add goal"}
              disabled={busy || !name || !target}
              onPress={() => void submit()}
            />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.paper },
  page: { padding: 16, paddingBottom: 40 },
  lead: { marginTop: 6, fontSize: 13, color: theme.dim },
  error: { marginTop: 10, fontSize: 13, color: theme.danger },
  loading: { marginTop: 12, fontSize: 13, color: theme.dim },
  empty: { marginTop: 12, fontSize: 13, color: theme.dim },
  top: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  topText: { flex: 1 },
  name: { fontSize: 15, fontWeight: "700", color: theme.ink },
  sub: { marginTop: 2, fontSize: 13, color: theme.ink2, fontVariant: ["tabular-nums"] },
  projection: { fontSize: 12, color: theme.dim, textAlign: "right", maxWidth: 130 },
  barWrap: { marginTop: 10 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  submitRow: { flexDirection: "row", marginTop: 14 },
});
