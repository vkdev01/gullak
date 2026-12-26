import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Category, ImportPreview as Preview, ImportRow } from "@gullak/core/api";
import { money, shortDate } from "@gullak/core/format";

import CategoryPicker from "@/components/review/CategoryPicker";
import { theme } from "@/theme";

/** The per-row decisions useImport keeps: absent means "import as proposed". */
export type ImportDecisions = Record<string, { action: "import" | "skip"; category_id?: string | null }>;

type Props = {
  preview: Preview;
  categories: Category[];
  decisions: ImportDecisions;
  willImport: number;
  busy: boolean;
  onCategory: (rowId: string, categoryId: string) => void;
  onSkip: (rowId: string) => void;
  onCommit: () => void;
  onCancel: () => void;
};

const STATUS_LABEL: Record<string, string> = {
  ready: "ready",
  review: "needs a look",
  duplicate: "already imported",
  imported: "imported",
  skipped: "skipped",
};

export default function ImportPreview({
  preview,
  categories,
  decisions,
  willImport,
  busy,
  onCategory,
  onSkip,
  onCommit,
  onCancel,
}: Props) {
  const { batch, rows } = preview;
  const ready = rows.filter((r) => r.status === "ready").length;
  const review = rows.filter((r) => r.status === "review").length;

  const chipFor = (row: ImportRow) =>
    row.is_duplicate
      ? styles.chipMuted
      : row.status === "ready"
        ? styles.chipOk
        : row.status === "review"
          ? styles.chipWarn
          : styles.chipMuted;

  return (
    <View style={styles.panel}>
      <View style={styles.head}>
        <Text style={styles.headTitle}>2 · Check what will land</Text>
        <Text style={styles.headNote} numberOfLines={1}>
          {batch.filename}
        </Text>
      </View>

      <View style={styles.chips}>
        <Text style={[styles.chip, styles.chipOk]}>{ready} ready</Text>
        <Text style={[styles.chip, styles.chipWarn]}>{review} need review</Text>
        <Text style={[styles.chip, styles.chipMuted]}>{batch.duplicate_count} already in the ledger</Text>
        <Text style={styles.chip}>{rows.length} rows read</Text>
      </View>

      {rows.map((row) => {
        const skipped = decisions[row.id]?.action === "skip";
        const status = skipped ? "skipped" : row.is_duplicate ? "duplicate" : row.status;
        return (
          <View key={row.id} style={[styles.row, (row.is_duplicate || skipped) && styles.rowMuted]}>
            <View style={styles.rowTop}>
              <Text style={styles.lineNo}>#{row.line_no}</Text>
              <View style={styles.main}>
                <Text style={styles.merchant} numberOfLines={1}>
                  {row.merchant}
                </Text>
                <Text style={styles.desc} numberOfLines={2}>
                  {row.description}
                </Text>
                <Text style={styles.meta}>
                  {shortDate(row.occurred_at)}
                  {row.category_name ? ` · ${row.category_name}` : ""}
                </Text>
              </View>
              <Text style={[styles.amount, row.direction === "credit" && styles.amountCredit]}>
                {row.direction === "credit" ? "+" : "−"}
                {money(row.amount)}
              </Text>
            </View>

            <View style={styles.rowMid}>
              <Text style={[styles.chip, chipFor(row)]}>{STATUS_LABEL[status] ?? status}</Text>
              {row.is_duplicate ? (
                <Text style={styles.dupNote}>Already in the ledger — this row will not be added again.</Text>
              ) : skipped ? (
                <Text style={styles.dupNote}>Skipped — it stays out of the ledger.</Text>
              ) : null}
            </View>

            <View style={styles.rowActions}>
              <CategoryPicker
                categories={categories}
                value={row.category_id ?? ""}
                title={`Category for ${row.merchant}`}
                emptyLabel="Uncategorised"
                disabled={row.is_duplicate || skipped}
                onChange={(id) => onCategory(row.id, id)}
              />
              {!row.is_duplicate && !skipped ? (
                <Pressable accessibilityRole="button" onPress={() => onSkip(row.id)} style={styles.skip}>
                  <Text style={styles.skipText}>Skip</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}

      {batch.warnings.length > 0 ? (
        <View style={styles.warnings}>
          {batch.warnings.slice(0, 5).map((w) => (
            <Text key={w} style={styles.warning}>
              · {w}
            </Text>
          ))}
          {batch.warnings.length > 5 ? (
            <Text style={styles.warning}>· …and {batch.warnings.length - 5} more</Text>
          ) : null}
        </View>
      ) : null}

      <Text style={styles.footNote}>
        {willImport} of {rows.length} rows will be added to the ledger
        {willImport === 0 && rows.length > 0 ? ". Nothing new here — these rows are already in the ledger." : "."}
      </Text>

      <View style={styles.foot}>
        <Pressable accessibilityRole="button" disabled={busy} onPress={onCancel} style={[styles.ghost, busy && styles.disabled]}>
          <Text style={styles.ghostText}>Cancel</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={busy || willImport === 0}
          onPress={onCommit}
          style={[styles.commit, (busy || willImport === 0) && styles.disabled]}
        >
          <Text style={styles.commitText}>{busy ? "Importing…" : `Import ${willImport} rows`}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginTop: 16,
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8 },
  headTitle: { fontSize: 17, fontWeight: "700", color: theme.ink },
  headNote: { flexShrink: 1, fontSize: 12, color: theme.dim },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: "600",
    color: theme.ink2,
    backgroundColor: theme.sunken,
    overflow: "hidden",
  },
  chipOk: { color: theme.greenInk, backgroundColor: theme.greenSoft },
  chipWarn: { color: theme.clayInk, backgroundColor: theme.claySoft },
  chipMuted: { color: theme.dim, backgroundColor: theme.sunken },
  row: {
    marginTop: 10,
    padding: 12,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  rowMuted: { backgroundColor: theme.sunken, borderColor: theme.lineSoft },
  rowTop: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  lineNo: { width: 30, fontSize: 12, color: theme.dim },
  main: { flex: 1 },
  merchant: { fontSize: 15, fontWeight: "600", color: theme.ink },
  desc: { marginTop: 2, fontSize: 13, color: theme.ink2 },
  meta: { marginTop: 2, fontSize: 12, color: theme.dim },
  amount: { fontSize: 15, fontWeight: "700", color: theme.ink },
  amountCredit: { color: theme.green },
  rowMid: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 8 },
  dupNote: { flexShrink: 1, fontSize: 12, color: theme.dim },
  rowActions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  skip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  skipText: { fontSize: 13, fontWeight: "600", color: theme.ink2 },
  warnings: {
    marginTop: 12,
    padding: 12,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.butterSoft,
  },
  warning: { fontSize: 12, color: theme.butterInk, lineHeight: 18 },
  footNote: { marginTop: 14, fontSize: 13, color: theme.dim },
  foot: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 12 },
  ghost: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  ghostText: { fontSize: 14, fontWeight: "600", color: theme.ink2 },
  commit: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  commitText: { fontSize: 14, fontWeight: "700", color: theme.card },
  disabled: { opacity: 0.45 },
});
