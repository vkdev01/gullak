import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { api } from "@gullak/core/api";
import type { ImportBatch } from "@gullak/core/api";

import { theme } from "@/theme";

type Props = { batch: ImportBatch; onReset: () => void };

export default function ImportResult({ batch, onReset }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [undone, setUndone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function undo() {
    setBusy(true);
    setError(null);
    try {
      const { deleted } = await api.undoImport(batch.id);
      setUndone(deleted);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const confirmUndo = () =>
    Alert.alert("Undo this import?", `Removes all ${batch.imported_count} entries this file added to the ledger.`, [
      { text: "Keep them", style: "cancel" },
      { text: "Remove all", style: "destructive", onPress: () => void undo() },
    ]);

  const nothingNew = batch.imported_count === 0 && batch.duplicate_count > 0;

  return (
    <View style={styles.panel}>
      <View style={styles.head}>
        <Text style={styles.headTitle}>3 · Done</Text>
        <Text style={styles.headNote} numberOfLines={1}>
          {batch.filename}
        </Text>
      </View>

      <View style={styles.chips}>
        {undone === null ? (
          <>
            <Text style={[styles.chip, styles.chipOk]}>{batch.imported_count} imported</Text>
            <Text style={[styles.chip, styles.chipMuted]}>{batch.duplicate_count} skipped as duplicates</Text>
            <Text style={[styles.chip, styles.chipWarn]}>{batch.review_count} to review</Text>
          </>
        ) : (
          <Text style={[styles.chip, styles.chipMuted]}>
            Import undone: {undone} {undone === 1 ? "entry" : "entries"} removed
          </Text>
        )}
      </View>

      {nothingNew ? (
        <Text style={styles.body}>
          Nothing new was added. Every row in this file is already in the ledger, so a second import of the same CSV
          changes nothing.
        </Text>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.note}>
        {undone !== null
          ? "Nothing from this file is left in the ledger."
          : batch.review_count > 0
            ? "Rows the importer was not sure about are waiting in the review queue."
            : "Every row was categorised with confidence."}
      </Text>

      <View style={styles.actions}>
        {undone === null && batch.imported_count > 0 ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={confirmUndo} style={[styles.ghost, busy && styles.disabled]}>
            <Text style={styles.ghostText}>{busy ? "Removing…" : "Undo this import"}</Text>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => router.push("/review")} style={styles.ghost}>
          <Text style={styles.ghostText}>Review queue</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onReset} style={styles.primary}>
          <Text style={styles.primaryText}>Import another</Text>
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
  body: { marginTop: 12, fontSize: 14, color: theme.ink2, lineHeight: 20 },
  error: { marginTop: 10, fontSize: 13, color: theme.danger },
  note: { marginTop: 12, fontSize: 13, color: theme.dim, lineHeight: 19 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  ghost: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  ghostText: { fontSize: 14, fontWeight: "600", color: theme.ink2 },
  primary: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  primaryText: { fontSize: 14, fontWeight: "700", color: theme.card },
  disabled: { opacity: 0.45 },
});
