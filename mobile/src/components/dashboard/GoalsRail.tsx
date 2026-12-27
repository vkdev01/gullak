import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Dashboard } from "@gullak/core/api";
import { money } from "@gullak/core/format";

import { Bar, Card, SectionHead } from "@/components/money/ui";
import { theme } from "@/theme";

export default function GoalsRail({ data }: { data: Dashboard }) {
  const router = useRouter();

  return (
    <Card>
      <SectionHead title="Goals" right="All goals →" onRight={() => router.push("/goals")} />

      {data.goals.length === 0 ? (
        <Text style={styles.empty}>
          No goals yet. A goal turns “I should save” into a number with a date.
        </Text>
      ) : (
        data.goals.slice(0, 3).map((goal) => (
          <Pressable key={goal.id} style={styles.goal} onPress={() => router.push("/goals")}>
            <View style={styles.goalTop}>
              <Text style={styles.name}>{goal.name}</Text>
              <Text style={styles.pct}>{Math.round(goal.progress_pct)}%</Text>
            </View>
            <Bar value={Math.min(goal.progress_pct, 100)} />
            <Text style={styles.amount}>
              {money(goal.contributed)} of {money(goal.target)}
            </Text>
            {goal.projected_finish ? (
              <Text style={styles.finish}>
                finishes{" "}
                {new Date(`${goal.projected_finish}T00:00:00`).toLocaleDateString("en-IN", {
                  month: "short",
                  year: "numeric",
                })}
              </Text>
            ) : null}
          </Pressable>
        ))
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: theme.dim },
  goal: { paddingVertical: 8 },
  goalTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  name: { fontSize: 14, fontWeight: "600", color: theme.ink, flex: 1 },
  pct: { fontSize: 13, fontWeight: "600", color: theme.greenInk, fontVariant: ["tabular-nums"] },
  amount: { marginTop: 5, fontSize: 13, color: theme.ink2, fontVariant: ["tabular-nums"] },
  finish: { fontSize: 12, color: theme.dim },
});
