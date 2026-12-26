import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { BudgetStatus, BudgetSuggestion } from "@gullak/core/api";
import { statusLabel } from "@gullak/core/budgets";
import { money, parseRupees } from "@gullak/core/format";
import { spendLink } from "@gullak/core/links";

import { useRouter } from "expo-router";

import { ledgerRoute } from "@/components/ledger/links";
import { Button, Field, PaceBar } from "@/components/money/ui";
import { theme } from "@/theme";

export type BudgetPatch = { amount?: number; rollover?: boolean; fixed?: boolean };

type Props = {
  budget: BudgetStatus;
  subtitle?: string;
  average: BudgetSuggestion | null;
  hero?: boolean;
  onUpdate: (body: BudgetPatch) => Promise<void>;
  onRemove: () => Promise<void>;
};

const TONE: Record<BudgetStatus["status"], string> = {
  on_track: theme.green,
  at_risk: theme.clay,
  over: theme.danger,
};

/** One budget: money spent against the period, with a pace marker for today. */
export default function BudgetCard({ budget, subtitle, average, hero = false, onUpdate, onRemove }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [amount, setAmount] = useState(String((budget.allocated - budget.carried) / 100));
  const [rollover, setRollover] = useState(budget.rollover);
  const [fixed, setFixed] = useState(budget.fixed);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const over = budget.remaining < 0;
  const income = budget.category_kind === "income";
  const rows = ledgerRoute(
    spendLink(budget.period_start, budget.period_end, budget.category_id ? { category: budget.category_id } : {}),
  );

  async function save() {
    const paise = parseRupees(amount);
    if (!paise) {
      setError("Enter an amount above zero");
      return;
    }
    setBusy(true);
    try {
      await onUpdate({ amount: paise, rollover, fixed });
      setEditing(false);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (income) {
    return (
      <View style={[styles.card, styles.cardBad]}>
        <Text style={styles.name}>{budget.name}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <Text style={styles.invalid}>
          {budget.category_name} is income, so nothing is ever spent against this budget, and it is left out of every
          total. Remove it; income is counted on the dashboard automatically.
        </Text>
        <View style={styles.actions}>
          <Button label="Remove this budget" small variant="ghost" onPress={() => void onRemove()} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.card, hero && styles.hero]}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.name}>{budget.name}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        <Text style={[styles.status, { color: TONE[budget.status] }]}>{statusLabel(budget)}</Text>
      </View>

      <View style={styles.figures}>
        <Text style={hero ? styles.bigFigure : styles.figure}>{money(budget.spent)}</Text>
        <Text style={styles.of}>of {money(budget.allocated)}</Text>
        <Text style={styles.pct}>{Math.round(budget.used_pct)}%</Text>
      </View>

      {budget.fixed ? null : <PaceBar usedPct={budget.used_pct} elapsedPct={budget.elapsed_pct} tone={TONE[budget.status]} />}

      <View style={styles.facts}>
        <Text style={[styles.fact, over && styles.factBad]}>
          {over
            ? `${money(-budget.remaining)} over`
            : `${money(budget.remaining)} ${budget.fixed ? "still to pay" : "left"}`}
        </Text>
        {budget.fixed ? <Text style={styles.factDim}>fixed bill</Text> : null}
        {!over && budget.daily_allowance > 0 ? (
          <Text style={styles.fact}>
            {money(budget.daily_allowance)}/day for {budget.days_left} {budget.days_left === 1 ? "day" : "days"}
          </Text>
        ) : null}
        {budget.projected !== null && budget.projected > budget.allocated ? (
          <Text style={styles.factWarn}>on pace for {money(budget.projected)}</Text>
        ) : null}
        {budget.carried !== 0 ? (
          <Text style={styles.fact}>
            {budget.carried > 0 ? `+${money(budget.carried)}` : money(budget.carried)} carried
          </Text>
        ) : null}
        {average ? (
          <Text style={styles.factDim}>
            avg {money(average.average)} over the last{" "}
            {average.periods === 1 ? "period" : `${average.periods} periods`}
          </Text>
        ) : null}
      </View>

      {editing ? (
        <View style={styles.panel}>
          <Field label="Per period (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
          <View style={styles.toggles}>
            <Pressable style={styles.check} onPress={() => setRollover((v) => !v)} accessibilityRole="checkbox">
              <Text style={[styles.box, rollover && styles.boxOn]}>{rollover ? "✓" : ""}</Text>
              <Text style={styles.checkLabel}>Carry unspent forward</Text>
            </Pressable>
            {budget.scope !== "overall" ? (
              <Pressable style={styles.check} onPress={() => setFixed((v) => !v)} accessibilityRole="checkbox">
                <Text style={[styles.box, fixed && styles.boxOn]}>{fixed ? "✓" : ""}</Text>
                <Text style={styles.checkLabel}>Fixed bill</Text>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.actions}>
            <Button label={busy ? "Saving…" : "Save"} small disabled={busy} onPress={() => void save()} />
            <Button label="Cancel" small variant="ghost" onPress={() => setEditing(false)} />
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      ) : confirming ? (
        <View style={styles.panel}>
          <Text style={styles.confirmText}>Remove the {budget.name} budget? Transactions are not touched.</Text>
          <View style={styles.actions}>
            <Button label="Remove" small onPress={() => void onRemove()} />
            <Button label="Keep it" small variant="ghost" onPress={() => setConfirming(false)} />
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          <Pressable onPress={() => router.push(rows)} hitSlop={6}>
            <Text style={styles.link}>See the rows</Text>
          </Pressable>
          <Pressable onPress={() => setEditing(true)} hitSlop={6}>
            <Text style={styles.link}>Change</Text>
          </Pressable>
          <Pressable onPress={() => setConfirming(true)} hitSlop={6}>
            <Text style={styles.link}>Remove</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12, padding: 14, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, },
  hero: { borderColor: theme.green, backgroundColor: theme.hover },
  cardBad: { borderColor: theme.clay },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  headText: { flex: 1 },
  name: { fontSize: 15, fontWeight: "700", color: theme.ink },
  subtitle: { marginTop: 2, fontSize: 12, color: theme.dim },
  status: { fontSize: 12, fontWeight: "700" },
  figures: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", gap: 6, marginTop: 10, marginBottom: 8 },
  figure: { fontSize: 20, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  bigFigure: { fontSize: 28, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  of: { fontSize: 13, color: theme.dim, fontVariant: ["tabular-nums"] },
  pct: { marginLeft: "auto", fontSize: 13, fontWeight: "600", color: theme.ink2, fontVariant: ["tabular-nums"] },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 10 },
  fact: { fontSize: 12, color: theme.ink2, fontVariant: ["tabular-nums"] },
  factBad: { color: theme.danger, fontWeight: "600" },
  factWarn: { fontSize: 12, color: theme.clayInk, fontWeight: "600" },
  factDim: { fontSize: 12, color: theme.dim },
  invalid: { marginTop: 8, fontSize: 13, color: theme.clayInk },
  panel: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.lineSoft },
  toggles: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 12 },
  check: { flexDirection: "row", alignItems: "center", gap: 8 },
  box: { width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: theme.line, textAlign: "center", lineHeight: 16, fontSize: 12, color: theme.card, backgroundColor: theme.card, },
  boxOn: { backgroundColor: theme.green, borderColor: theme.green },
  checkLabel: { fontSize: 13, color: theme.ink2 },
  confirmText: { fontSize: 13, color: theme.ink2 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 14, marginTop: 12 },
  link: { fontSize: 13, fontWeight: "600", color: theme.green },
  error: { marginTop: 8, fontSize: 12, color: theme.danger },
});
