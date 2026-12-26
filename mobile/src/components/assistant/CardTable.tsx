import { StyleSheet, Text, View, type DimensionValue } from "react-native";

import type { Card } from "@gullak/core/sarvam/agent";

import { theme } from "@/theme";

const width = (pct: number): DimensionValue => `${Math.min(Math.max(pct, 0), 100)}%`;

/** A ledger card: a header row and one row per figure, drawn by the app. */
export default function CardTable({ card }: { card: Card }) {
  if (card.tiles) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>{card.title}</Text>
        <View style={styles.tiles}>
          {card.rows.map((row, i) => (
            <View key={`${row.label}-${i}`} style={[styles.tile, i === 0 && styles.tileLead]}>
              <Text style={[styles.tileValue, row.warn && styles.warn]}>{row.value}</Text>
              <Text style={[styles.tileLabel, i === 0 && styles.tileLabelLead]}>{row.label}</Text>
              {row.sub ? <Text style={[styles.sub, i === 0 && styles.tileLabelLead]}>{row.sub}</Text> : null}
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{card.title}</Text>
      <View style={styles.headerRow}>
        <Text style={styles.headerCell}>Item</Text>
        <Text style={[styles.headerCell, styles.valueCell]}>Value</Text>
      </View>
      {card.rows.map((row, i) => (
        <View key={`${row.label}-${i}`} style={styles.row}>
          <View style={styles.rowMain}>
            <View style={styles.labelWrap}>
              <Text style={[styles.label, row.warn && styles.warn]}>{row.label}</Text>
              {row.sub ? <Text style={styles.sub}>{row.sub}</Text> : null}
            </View>
            <Text style={[styles.value, row.warn && styles.warn]}>{row.value}</Text>
          </View>
          {row.pct !== undefined ? (
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: width(row.pct) }, row.warn && styles.barFillWarn]} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: "stretch",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  title: { fontSize: 13, fontWeight: "700", color: theme.ink, marginBottom: 10 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.line,
  },
  headerCell: { flex: 1, fontSize: 11, fontWeight: "700", letterSpacing: 0.4, color: theme.dim, textTransform: "uppercase" },
  valueCell: { flex: 0, textAlign: "right", minWidth: 90 },
  row: { paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: theme.lineSoft },
  rowMain: { flexDirection: "row", alignItems: "baseline", columnGap: 12 },
  labelWrap: { flex: 1 },
  label: { fontSize: 14, color: theme.ink },
  sub: { fontSize: 11, color: theme.dim, marginTop: 2 },
  value: { fontSize: 14, fontWeight: "700", color: theme.ink },
  warn: { color: theme.clayInk },
  barTrack: {
    height: 6,
    marginTop: 6,
    borderRadius: 3,
    backgroundColor: theme.sunken,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 3, backgroundColor: theme.green },
  barFillWarn: { backgroundColor: theme.clay },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: {
    minWidth: 130,
    flexGrow: 1,
    flexBasis: "45%",
    padding: 12,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.sunken,
  },
  tileLead: { backgroundColor: theme.greenInk },
  tileValue: { fontSize: 20, fontWeight: "700", color: theme.ink },
  tileLabel: { fontSize: 11, color: theme.dim, marginTop: 2 },
  tileLabelLead: { color: theme.greenSoft },
});
