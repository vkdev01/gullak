import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Dashboard, Insight } from "@gullak/core/api";
import { spendLink } from "@gullak/core/links";

import { ledgerRoute } from "@/components/ledger/links";
import { Card, SectionHead } from "@/components/money/ui";
import { theme } from "@/theme";

function rowsFor(insight: Insight, data: Dashboard): string | null {
  const facts = insight.fact_pack as { category_id?: string; merchant?: string };
  const period = spendLink(data.period_start, data.period_end);
  if (insight.kind === "month_delta" && facts.category_id) {
    return facts.category_id === "none" || facts.category_id === "uncategorised"
      ? ledgerRoute({ ...period, view: "uncategorised" })
      : ledgerRoute({ ...period, category: facts.category_id });
  }
  if (facts.merchant) return ledgerRoute({ ...period, q: facts.merchant });
  return null;
}

export default function InsightList({ data }: { data: Dashboard }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);

  if (data.insights.length === 0) {
    return (
      <Card>
        <SectionHead title="What moved" />
        <Text style={styles.empty}>
          Nothing worth flagging yet. Insights appear once there is a month of history to compare against.
        </Text>
      </Card>
    );
  }

  return (
    <View style={styles.wrap}>
      {data.insights.slice(0, 3).map((insight, i) => {
        const id = `${insight.kind}-${i}`;
        const route = rowsFor(insight, data);
        return (
          <View key={id} style={[styles.insight, insight.severity === "warn" && styles.warn]}>
            <Text style={styles.title}>{insight.title}</Text>
            <View style={styles.actions}>
              {route ? (
                <Pressable onPress={() => router.push(route)} hitSlop={6}>
                  <Text style={styles.action}>show the rows</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => setOpen(open === id ? null : id)} hitSlop={6}>
                <Text style={styles.action}>{open === id ? "hide" : "how this was calculated"}</Text>
              </Pressable>
            </View>
            {open === id ? <Text style={styles.facts}>{JSON.stringify(insight.fact_pack, null, 2)}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 12, gap: 8 },
  empty: { fontSize: 13, color: theme.dim },
  insight: {
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  warn: { borderColor: theme.clay, backgroundColor: theme.claySoft },
  title: { fontSize: 14, fontWeight: "600", color: theme.ink },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 8 },
  action: { fontSize: 13, fontWeight: "600", color: theme.green },
  facts: {
    marginTop: 10,
    padding: 10,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.sunken,
    fontSize: 12,
    color: theme.ink2,
  },
});
