import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Dashboard } from "@gullak/core/api";
import { addDays, money, shortDate, todayISO } from "@gullak/core/format";

import { ledgerRoute } from "@/components/ledger/links";
import { Card, SectionHead } from "@/components/money/ui";
import { theme } from "@/theme";

export default function DueSoon({ data }: { data: Dashboard }) {
  const router = useRouter();
  const yearAgo = addDays(todayISO(), -365);

  return (
    <Card>
      <SectionHead title="Due this period" right={data.committed ? `${money(data.committed)} committed` : undefined} />

      {data.due_soon.length === 0 ? (
        <Text style={styles.empty}>No recurring charges detected in this period.</Text>
      ) : (
        data.due_soon.map((item) => (
          <Pressable
            key={`${item.merchant}-${item.due}`}
            style={styles.row}
            onPress={() => router.push(ledgerRoute({ q: item.merchant, from: yearAgo, to: todayISO() }))}
          >
            <View style={styles.left}>
              <Text style={styles.merchant} numberOfLines={1}>
                {item.merchant}
              </Text>
              <Text style={styles.cadence}>{item.cadence}</Text>
            </View>
            <View style={styles.right}>
              <Text style={styles.amount}>{money(item.amount)}</Text>
              <Text style={styles.cadence}>{shortDate(item.due)}</Text>
            </View>
          </Pressable>
        ))
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: theme.dim },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: theme.lineSoft,
  },
  left: { flex: 1, paddingRight: 10 },
  right: { alignItems: "flex-end" },
  merchant: { fontSize: 14, fontWeight: "600", color: theme.ink },
  cadence: { fontSize: 12, color: theme.dim },
  amount: { fontSize: 14, fontWeight: "600", color: theme.ink, fontVariant: ["tabular-nums"] },
});
