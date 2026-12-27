import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Dashboard } from "@gullak/core/api";
import { useAccounts } from "@gullak/core/hooks/useAccounts";
import { storage } from "@gullak/core/storage";

import { theme } from "@/theme";

const DISMISSED = "gullak.ui.setupDismissed";

type Step = { done: boolean; label: string; route: string; hint: string };

/** The first-run path from an empty ledger to a plan. Disappears once every step is done. */
export default function SetupChecklist({ data }: { data: Dashboard }) {
  const router = useRouter();
  const { accounts, loading } = useAccounts();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(storage.getItem(DISMISSED) === "1");
  }, []);

  const steps: Step[] = [
    { done: accounts.length > 0, label: "Add an account", route: "/accounts", hint: "Bank, card or cash" },
    {
      done: data.spent > 0 || data.income > 0,
      label: "Bring in this month",
      route: "/import",
      hint: "Import a CSV statement",
    },
    { done: data.budgets.length > 0, label: "Set a budget", route: "/budgets", hint: "One category is enough to start" },
    { done: data.goals.length > 0, label: "Name a goal", route: "/goals", hint: "A number with a date" },
  ];
  const doneCount = steps.filter((step) => step.done).length;

  if (loading || dismissed || doneCount === steps.length) return null;

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View>
          <Text style={styles.title}>Set up your month</Text>
          <Text style={styles.count}>
            {doneCount} of {steps.length} done
          </Text>
        </View>
        <Pressable
          hitSlop={8}
          onPress={() => {
            storage.setItem(DISMISSED, "1");
            setDismissed(true);
          }}
        >
          <Text style={styles.hide}>Hide</Text>
        </Pressable>
      </View>

      {steps.map((step) => (
        <Pressable key={step.label} style={styles.step} onPress={() => router.push(step.route)}>
          <View style={[styles.tick, step.done && styles.tickDone]}>
            <Text style={styles.tickMark}>{step.done ? "✓" : ""}</Text>
          </View>
          <View style={styles.stepText}>
            <Text style={[styles.stepLabel, step.done && styles.stepLabelDone]}>{step.label}</Text>
            <Text style={styles.stepHint}>{step.done ? "Done" : step.hint}</Text>
          </View>
          <Text style={styles.caret}>›</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 },
  title: { fontSize: 16, fontWeight: "700", color: theme.ink },
  count: { marginTop: 2, fontSize: 12, color: theme.dim },
  hide: { fontSize: 13, fontWeight: "600", color: theme.dim },
  step: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  tick: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.line,
    alignItems: "center",
    justifyContent: "center",
  },
  tickDone: { borderColor: theme.green, backgroundColor: theme.greenSoft },
  tickMark: { fontSize: 11, fontWeight: "700", color: theme.greenInk },
  stepText: { flex: 1, marginLeft: 10 },
  stepLabel: { fontSize: 14, fontWeight: "600", color: theme.ink },
  stepLabelDone: { color: theme.dim },
  stepHint: { fontSize: 12, color: theme.dim },
  caret: { fontSize: 18, color: theme.dim },
});
