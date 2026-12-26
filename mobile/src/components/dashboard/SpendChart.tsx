import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Dashboard } from "@gullak/core/api";
import { money, shortDate, toISODate } from "@gullak/core/format";
import { spendLink } from "@gullak/core/links";

import { ledgerRoute } from "@/components/ledger/links";
import { Card, SectionHead } from "@/components/money/ui";
import { theme } from "@/theme";

const HEIGHT = 40;

/** Scale to the typical day, so one rent payment does not flatten the month. */
function scaleFor(amounts: number[]): number {
  const sorted = amounts.filter((a) => a > 0).sort((a, b) => a - b);
  if (sorted.length === 0) return 1;
  const max = sorted[sorted.length - 1];
  const p90 = sorted[Math.floor((sorted.length - 1) * 0.9)];
  return Math.max(Math.min(max, p90 * 2), 1);
}

export default function SpendChart({ data }: { data: Dashboard }) {
  const router = useRouter();
  const points = data.sparkline;
  if (points.length === 0) return null;

  const dayRoute = (date: string) => ledgerRoute(spendLink(date, date));

  const today = toISODate(new Date());
  const past = points.filter((p) => p.date <= today);
  const scale = scaleFor(past.map((p) => p.amount));
  const offScale = past.filter((p) => p.amount > scale);

  return (
    <Card>
      <SectionHead title="Daily spend" right={`${money(data.spent)} this period`} />

      <View style={styles.chart}>
        {points.map((p) => {
          const hidden = p.date > today || p.amount === 0;
          const clipped = p.amount > scale;
          const height = clipped ? HEIGHT : Math.max((p.amount / scale) * (HEIGHT - 2), 0.6);
          return (
            <Pressable
              key={p.date}
              style={styles.column}
              disabled={hidden}
              onPress={() => router.push(dayRoute(p.date))}
              hitSlop={2}
            >
              {hidden ? null : (
                <View
                  style={[
                    styles.bar,
                    { height },
                    clipped ? styles.barClipped : styles.barDay,
                  ]}
                />
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.axis}>
        <Text style={styles.axisText}>{shortDate(points[0].date)}</Text>
        <Text style={styles.axisText}>{shortDate(points[Math.floor(points.length / 2)].date)}</Text>
        <Text style={styles.axisText}>{shortDate(points[points.length - 1].date)}</Text>
      </View>

      {offScale.length > 0 ? (
        <View style={styles.offScale}>
          <Text style={styles.offLabel}>Off the scale:</Text>
          {offScale.map((p) => (
            <Pressable key={p.date} onPress={() => router.push(dayRoute(p.date))} hitSlop={4}>
              <Text style={styles.offItem}>
                {shortDate(p.date)} {money(p.amount)}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: "row", alignItems: "flex-end", height: HEIGHT, gap: 1 },
  column: { flex: 1, height: HEIGHT, justifyContent: "flex-end" },
  bar: { width: "100%", borderTopLeftRadius: 1, borderTopRightRadius: 1 },
  barDay: { backgroundColor: theme.green },
  barClipped: { backgroundColor: theme.clay },
  axis: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  axisText: { fontSize: 11, color: theme.dim },
  offScale: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  offLabel: { fontSize: 12, color: theme.dim },
  offItem: { fontSize: 12, fontWeight: "600", color: theme.green, fontVariant: ["tabular-nums"] },
});
