import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { BudgetStatus, Category } from "@gullak/core/api";
import { reservedByBudgets } from "@gullak/core/budgets";
import { money, ordinal, parseRupees, shortDate } from "@gullak/core/format";
import { useBudgets } from "@gullak/core/hooks/useBudgets";
import { useCategories } from "@gullak/core/hooks/useCategories";

import BudgetCard from "@/components/money/BudgetCard";
import NewBudgetForm from "@/components/money/NewBudgetForm";
import { Button, Card, Choice, SectionHead, StackHeader } from "@/components/money/ui";
import { theme } from "@/theme";

function subtitleFor(budget: BudgetStatus, categories: Category[]): string | undefined {
  if (budget.scope === "group") {
    const kids = categories.filter((c) => c.parent_id === budget.category_id).map((c) => c.name);
    return kids.length ? `All of it: ${kids.join(", ")}` : undefined;
  }
  return categories.find((c) => c.id === budget.parent_id)?.name;
}

const DAYS = Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: ordinal(i + 1) }));

export default function BudgetsScreen() {
  const router = useRouter();
  const budgets = useBudgets();
  const { categories, reload: reloadCategories } = useCategories();
  const [overallInput, setOverallInput] = useState("");
  const [overallError, setOverallError] = useState<string | null>(null);

  const { overall, categoryBudgets, household } = budgets;
  const period = budgets.statuses[0] ?? null;
  const overallAverage = budgets.averageFor(null);
  const allocated = reservedByBudgets(categoryBudgets.map((x) => ({ ...x, remaining: x.allocated })));

  async function setOverall() {
    const paise = parseRupees(overallInput);
    if (!paise) {
      setOverallError("Enter an amount above zero");
      return;
    }
    try {
      await budgets.create({ category_id: null, amount: paise });
      setOverallInput("");
      setOverallError(null);
    } catch (e) {
      setOverallError((e as Error).message);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <StackHeader title="Budgets" onBack={() => router.back()} />
        <Text style={styles.lead}>
          One overall number for everything you spend in a period, split into category budgets where you want a closer
          watch. The fill is money spent; the marker is today. Fill past the marker means you are spending faster than
          the period is passing.
        </Text>

        <View style={styles.periodBar}>
          <Text style={styles.periodText}>
            {period
              ? `${shortDate(period.period_start)} – ${shortDate(period.period_end)} · ${period.days_left} days left`
              : "This period"}
          </Text>
          {household ? (
            <View style={styles.cycle}>
              <Text style={styles.cycleLabel}>Periods start on the</Text>
              <View style={styles.cyclePick}>
                <Choice
                  value={String(household.cycle_start_day)}
                  title="Day each budget period starts"
                  options={DAYS}
                  onChange={(day) => void budgets.setCycleDay(Number(day))}
                />
              </View>
              <Text style={styles.cycleHint}>set it to your salary day</Text>
            </View>
          ) : null}
        </View>

        {budgets.error ? <Text style={styles.error}>Could not load budgets: {budgets.error}</Text> : null}

        {budgets.loading ? (
          <Text style={styles.loading}>Loading budgets…</Text>
        ) : overall ? (
          <BudgetCard
            hero
            budget={overall}
            subtitle="Everything you spend, transfers excluded"
            average={overallAverage}
            onUpdate={(body) => budgets.update(overall.id, body)}
            onRemove={() => budgets.remove(overall.id)}
          />
        ) : (
          <Card>
            <SectionHead title="Set an overall monthly budget" />
            <Text style={styles.lead}>
              One number for all spending: rent, fuel, food, everything. Category budgets below then split it up, and the
              dashboard uses it to work out what is free to spend.
            </Text>
            {overallAverage ? (
              <Text style={styles.hint}>
                Your last {overallAverage.periods === 1 ? "period" : `${overallAverage.periods} periods`} averaged{" "}
                {money(overallAverage.average)}.{" "}
                <Text
                  style={styles.link}
                  onPress={() => setOverallInput(String(Math.ceil(overallAverage.average / 100)))}
                >
                  Use it
                </Text>
              </Text>
            ) : null}
            <Text style={styles.label}>Per period (₹)</Text>
            <TextInput
              value={overallInput}
              onChangeText={setOverallInput}
              keyboardType="decimal-pad"
              placeholder="60,000"
              placeholderTextColor={theme.dim}
              style={styles.input}
            />
            <View style={styles.submitRow}>
              <Button label="Set budget" disabled={!overallInput} onPress={() => void setOverall()} />
            </View>
            {overallError ? <Text style={styles.error}>{overallError}</Text> : null}
          </Card>
        )}

        {overall && categoryBudgets.length > 0 ? (
          <Text style={[styles.alloc, allocated > overall.allocated && styles.allocWarn]}>
            {allocated > overall.allocated
              ? `Category budgets add up to ${money(allocated)}, ${money(allocated - overall.allocated)} more than the overall budget.`
              : `Category budgets hold ${money(allocated)} of ${money(overall.allocated)}; the other ${money(
                  overall.allocated - allocated,
                )} covers everything without its own budget.`}
          </Text>
        ) : null}

        {categoryBudgets.map((budget) => (
          <BudgetCard
            key={budget.id}
            budget={budget}
            subtitle={subtitleFor(budget, categories)}
            average={budgets.averageFor(budget.category_id)}
            onUpdate={(body) => budgets.update(budget.id, body)}
            onRemove={() => budgets.remove(budget.id)}
          />
        ))}

        <NewBudgetForm
          categories={categories}
          budgets={categoryBudgets}
          averageFor={budgets.averageFor}
          onCreate={(input) => budgets.create(input)}
          onCategoryCreated={() => reloadCategories()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.paper },
  page: { padding: 16, paddingBottom: 40 },
  lead: { marginTop: 6, fontSize: 13, color: theme.dim },
  periodBar: {
    marginTop: 12,
    padding: 12,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
    gap: 8,
  },
  periodText: { fontSize: 13, fontWeight: "600", color: theme.ink },
  cycle: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  cycleLabel: { fontSize: 12, color: theme.dim },
  cyclePick: { width: 110 },
  cycleHint: { fontSize: 12, color: theme.dim, fontStyle: "italic" },
  error: { marginTop: 10, fontSize: 13, color: theme.danger },
  loading: { marginTop: 16, fontSize: 13, color: theme.dim },
  hint: { marginTop: 8, fontSize: 13, color: theme.dim },
  link: { color: theme.green, fontWeight: "600" },
  label: { marginTop: 12, marginBottom: 5, fontSize: 12, fontWeight: "600", color: theme.ink2 },
  input: {
    borderWidth: 1,
    borderColor: theme.line,
    borderRadius: theme.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: theme.ink,
    backgroundColor: theme.card,
  },
  submitRow: { flexDirection: "row", marginTop: 12 },
  alloc: { marginTop: 12, fontSize: 13, color: theme.ink2 },
  allocWarn: { color: theme.clayInk },
});
