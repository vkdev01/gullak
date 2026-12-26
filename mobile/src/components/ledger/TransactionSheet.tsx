import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { api, type Category, type TransactionDetail } from "@gullak/core/api";
import { money, parseRupees } from "@gullak/core/format";
import { normaliseTags } from "@gullak/core/tags";

import CategorySheet from "@/components/ledger/CategorySheet";
import { Button, Choice, Field } from "@/components/money/ui";
import { theme } from "@/theme";

type Props = {
  id: string | null;
  categories: Category[];
  onClose: () => void;
  onRecategorise: (id: string, categoryId: string) => void;
  onChanged: () => void;
  onDeleted: (deleted: number) => void;
};

type Form = {
  merchant: string;
  amount: string;
  date: string;
  note: string;
  tags: string;
  direction: "debit" | "credit";
};


/** One transaction, open as a sheet: rename it, change amount or date, file it, delete it. */
export default function TransactionSheet({ id, categories, onClose, onRecategorise, onChanged, onDeleted }: Props) {
  const [detail, setDetail] = useState<TransactionDetail | null>(null);
  const [form, setForm] = useState<Form>({ merchant: "", amount: "", date: "", note: "", tags: "", direction: "debit" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [picking, setPicking] = useState(false);

  const set = (patch: Partial<Form>) => setForm((prev) => ({ ...prev, ...patch }));

  function load(row: TransactionDetail) {
    setDetail(row);
    setForm({
      merchant: row.merchant,
      amount: String(row.amount / 100),
      date: row.occurred_at,
      note: row.note ?? "",
      tags: (row.tags ?? []).join(" "),
      direction: row.direction,
    });
  }

  useEffect(() => {
    setDetail(null);
    setError(null);
    setSaved(false);
    setConfirming(false);
    if (!id) return;
    let live = true;
    api
      .transaction(id)
      .then((row) => live && load(row))
      .catch((e) => live && setError((e as Error).message));
    return () => void (live = false);
  }, [id]);

  const tags = normaliseTags(form.tags);
  const paise = parseRupees(form.amount);
  const locked = !!detail?.transfer_id; // a transfer half: amount, date and direction follow the other side
  const dirty =
    !!detail &&
    (form.note.trim() !== (detail.note ?? "") ||
      tags.join(" ") !== (detail.tags ?? []).join(" ") ||
      form.merchant.trim() !== detail.merchant ||
      (!locked && (paise !== detail.amount || form.date !== detail.occurred_at || form.direction !== detail.direction)));

  async function save() {
    if (!detail) return;
    if (!form.merchant.trim()) return setError("A name is needed, e.g. Swiggy or Rent");
    if (!locked && !paise) return setError("Enter an amount above zero");
    setBusy(true);
    try {
      const updated = await api.updateTransaction(detail.id, {
        note: form.note.trim(),
        tags,
        merchant: form.merchant.trim(),
        ...(locked ? {} : { amount: paise ?? undefined, occurred_at: form.date, direction: form.direction }),
      });
      load({ ...detail, ...updated, tags: updated.tags ?? [] });
      setSaved(true);
      setError(null);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!detail) return;
    setBusy(true);
    try {
      const { deleted } = await api.deleteTransaction(detail.id);
      onDeleted(deleted);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  const incoming = detail?.direction === "credit";

  return (
    <Modal visible={Boolean(id)} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.head}>
            <Text style={styles.kicker}>Transaction</Text>
            <Text style={styles.close} onPress={onClose} suppressHighlighting>
              ×
            </Text>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {!detail && !error ? <Text style={styles.meta}>Loading…</Text> : null}

          {detail ? (
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.merchant}>{detail.merchant}</Text>
              <Text style={styles.meta}>
                {detail.occurred_at} · {detail.account_name ?? "—"}
              </Text>
              <Text style={[styles.amount, incoming && styles.incoming]}>
                {incoming ? "+" : "−"}
                {money(detail.amount)}
              </Text>
              <Text style={styles.label}>Category</Text>
              <Pressable onPress={() => setPicking(true)} style={styles.picker} accessibilityRole="button">
                <Text style={styles.pickerText}>
                  {detail.category_name ?? "Uncategorised"}
                  {detail.category_parent ? ` · ${detail.category_parent}` : ""}
                </Text>
                <Text style={styles.chevron}>▾</Text>
              </Pressable>

              <Field label="Name" value={form.merchant} maxLength={160} onChangeText={(v) => set({ merchant: v })} />
              <Field
                label="Amount (₹)"
                value={form.amount}
                editable={!locked}
                keyboardType="decimal-pad"
                onChangeText={(v) => set({ amount: v })}
              />
              <Field
                label="Date"
                value={form.date}
                editable={!locked}
                placeholder="YYYY-MM-DD"
                onChangeText={(v) => set({ date: v })}
              />

              <Text style={styles.label}>Direction</Text>
              <Choice
                value={form.direction}
                title="Money in or out"
                options={[
                  { value: "debit", label: "Money out" },
                  { value: "credit", label: "Money in" },
                ]}
                onChange={(v) => set({ direction: v === "credit" ? "credit" : "debit" })}
              />
              {locked ? (
                <Text style={styles.meta}>
                  One half of a transfer: amount, date and direction are fixed.
                </Text>
              ) : null}

              <Field
                label="Description"
                value={form.note}
                multiline
                maxLength={2000}
                placeholder="What was this for?"
                onChangeText={(v) => set({ note: v })}
              />
              <Field
                label="Tags"
                value={form.tags}
                autoCapitalize="none"
                placeholder="car trip family — separate with spaces"
                onChangeText={(v) => set({ tags: v })}
              />
              {tags.length > 0 ? (
                <Text style={styles.tagPreview}>{tags.map((t) => `#${t}`).join("  ")}</Text>
              ) : null}

              <View style={styles.row}>
                <Button
                  label={busy ? "Saving…" : "Save changes"}
                  small
                  disabled={busy || !dirty}
                  onPress={() => void save()}
                />
                {saved && !dirty ? <Text style={styles.meta}>Saved</Text> : null}
              </View>

              <View style={styles.danger}>
                {confirming ? (
                  <>
                    <Text style={styles.meta}>
                      Delete {detail.merchant}?{" "}
                      {detail.transfer_id
                        ? "Both halves of the transfer go."
                        : "Balances and totals change back; this cannot be undone."}
                    </Text>
                    <View style={styles.row}>
                      <Button
                        label={busy ? "Deleting…" : "Yes, delete it"}
                        small
                        disabled={busy}
                        onPress={() => void remove()}
                      />
                      <Button label="Keep it" small variant="ghost" onPress={() => setConfirming(false)} />
                    </View>
                  </>
                ) : (
                  <Text style={styles.deleteLink} onPress={() => setConfirming(true)} suppressHighlighting>
                    Delete this entry
                  </Text>
                )}
              </View>
            </ScrollView>
          ) : null}
        </Pressable>
      </Pressable>

      <CategorySheet
        visible={picking}
        categories={categories}
        value={detail?.category_id ?? null}
        onPick={(categoryId) => {
          if (!detail) return;
          onRecategorise(detail.id, categoryId);
          const picked = categories.find((c) => c.id === categoryId);
          setDetail({ ...detail, category_id: categoryId || null, category_name: picked?.name ?? null });
        }}
        onClose={() => setPicking(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: theme.scrim },
  sheet: { maxHeight: "88%", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, borderTopLeftRadius: theme.radius, borderTopRightRadius: theme.radius, backgroundColor: theme.card, },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  kicker: { fontSize: 12, fontWeight: "700", color: theme.dim },
  close: { fontSize: 22, lineHeight: 24, color: theme.dim, paddingHorizontal: 6 },
  error: { marginBottom: 8, fontSize: 13, color: theme.danger },
  merchant: { fontSize: 17, fontWeight: "700", color: theme.ink },
  meta: { marginTop: 2, fontSize: 12, color: theme.dim },
  amount: { marginTop: 12, fontSize: 26, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  incoming: { color: theme.green },
  label: { marginTop: 14, marginBottom: 5, fontSize: 12, fontWeight: "600", color: theme.ink2 },
  picker: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 10, borderRadius: theme.radiusSm, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, },
  pickerText: { flex: 1, fontSize: 14, color: theme.ink },
  chevron: { marginLeft: 8, fontSize: 12, color: theme.dim },
  tagPreview: { marginTop: 6, fontSize: 12, fontWeight: "600", color: theme.greenInk },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 14 },
  danger: { marginTop: 18, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.lineSoft },
  deleteLink: { fontSize: 13, fontWeight: "600", color: theme.danger },
});
