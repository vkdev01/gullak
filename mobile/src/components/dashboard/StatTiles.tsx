import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Dashboard } from "@gullak/core/api";
import { money } from "@gullak/core/format";
import { flowLink, spendLink } from "@gullak/core/links";

import { ledgerRoute } from "@/components/ledger/links";
import { theme } from "@/theme";

type Tile = { label: string; value: number; tone: string; soft: string; route: string | null };

export default function StatTiles({ data }: { data: Dashboard }) {
  const router = useRouter();
  const { period_start: from, period_end: to } = data;
  const tiles: Tile[] = [
    {
      label: "Income",
      value: data.income,
      tone: theme.greenInk,
      soft: theme.greenSoft,
      route: ledgerRoute(flowLink("income", from, to)),
    },
    {
      label: "Spent",
      value: data.spent,
      tone: theme.clayInk,
      soft: theme.claySoft,
      route: ledgerRoute(spendLink(from, to)),
    },
    { label: "Saved & invested", value: data.invested, tone: theme.ink2, soft: theme.sunken, route: "/savings" },
    { label: "Bills still due", value: data.committed, tone: theme.butterInk, soft: theme.butterSoft, route: null },
  ];

  return (
    <View style={styles.tiles}>
      {tiles.map((tile) => (
        <Pressable
          key={tile.label}
          style={[styles.tile, { backgroundColor: tile.soft }]}
          disabled={!tile.route}
          onPress={() => tile.route && router.push(tile.route)}
        >
          <Text style={[styles.label, { color: tile.tone }]}>{tile.label}</Text>
          <Text style={[styles.value, { color: tile.tone }]}>{money(tile.value)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "48.5%", padding: 12, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.line },
  label: { fontSize: 12, fontWeight: "600" },
  value: { marginTop: 4, fontSize: 19, fontWeight: "700", fontVariant: ["tabular-nums"] },
});
