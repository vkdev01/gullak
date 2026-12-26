import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { api, type BudgetStatus, type BudgetSuggestion, type Category } from "@gullak/core/api";
import { money, parseRupees } from "@gullak/core/format";

import { Button, Choice, Field, SectionHead } from "@/components/money/ui";
import { theme } from "@/theme";

type Props = {
  categories: Category[];
  budgets: BudgetStatus[];
  averageFor: (categoryId: string | null) => BudgetSuggestion | null;
  onCreate: (input: { category_id: string | null; amount: number; rollover: boolean; fixed: boolean }) => Promise<void>;
  onCategoryCreated: (category: Category) => Promise<void> | void;
};

/** Budget a whole group (all of Transport) or one category inside it (just Fuel). */
export default function NewBudgetForm({ categories, budgets, averageFor, onCreate, onCategoryCreated }: Props) {
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [rollover, setRollover] = useState(false);
  const [fixed, setFixed] = useState(false);
  const [newName, setNewName] = useState("");
  const [newParent, setNewParent] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const budgeted = useMemo(() => new Set(budgets.map((b) => b.category_id)), [budgets]);
  const groups = useMemo(() => categories.filter((c) => !c.parent_id && c.kind === "expense"), [categories]);
  const leaves = useMemo(() => categories.filter((c) => c.parent_id && c.kind !== "income"), [categories]);
  const average = categoryId ? averageFor(categoryId) : null;

  const options = useMemo(
    () => [
      { value: "", label: "Pick a category…" },
      ...groups
        .filter((g) => !budgeted.has(g.id))
        .map((g) => ({ value: g.id, label: g.name, hint: "whole group" })),
      ...leaves
        .filter((c) => !budgeted.has(c.id))
        .map((c) => ({
          value: c.id,
          label: c.name,
          hint: groups.find((g) => g.id === c.parent_id)?.name,
        })),
    ],
    [groups, leaves, budgeted],
  );

  async function createCategory() {
    if (!newName.trim() || !newParent) return;
    setBusy(true);
    try {
      const made = await api.createCategory({ name: newName.trim(), parent_id: newParent });
      await onCategoryCreated(made);
      setCategoryId(made.id);
      setNewName("");
      setCreating(false);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    const paise = parseRupees(amount);
    if (!categoryId) {
      setError("Pick a category");
      return;
    }
    if (!paise) {
      setError("Enter an amount above zero");
      return;
    }
    setBusy(true);
    try {
      await onCreate({ category_id: categoryId, amount: paise, rollover, fixed });
      setCategoryId("");
      setAmount("");
      setRollover(false);
      setFixed(false);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.form}>
      <SectionHead title="Add a category budget" />
      <Text style={styles.lead}>
        Budget a whole group (all of Transport) or one category inside it (just Fuel). A group budget counts every
        category under it.
      </Text>

      <View style={styles.field}>
        <Text style={styles.label}>Category</Text>
        <Choice
          value={categoryId}
          title="Category to budget"
          placeholder="Search, e.g. fuel or transport"
          options={options}
          onChange={(id) => {
            setCategoryId(id);
            setError(null);
          }}
        />
        <Pressable onPress={() => setCreating((v) => !v)} hitSlop={6}>
          <Text style={styles.link}>{creating ? "Cancel new category" : "+ New category"}</Text>
        </Pressable>
      </View>

      <Field
        label="Per period (₹)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="4,000"
      />

      <View style={styles.toggles}>
        <Pressable style={styles.check} onPress={() => setRollover((v) => !v)} accessibilityRole="checkbox">
          <Text style={[styles.box, rollover && styles.boxOn]}>{rollover ? "✓" : ""}</Text>
          <Text style={styles.checkLabel}>Carry unspent forward</Text>
        </Pressable>
        <Pressable style={styles.check} onPress={() => setFixed((v) => !v)} accessibilityRole="checkbox">
          <Text style={[styles.box, fixed && styles.boxOn]}>{fixed ? "✓" : ""}</Text>
          <Text style={styles.checkLabel}>Fixed bill</Text>
        </Pressable>
      </View>

      {average ? (
        <Text style={styles.hint}>
          You spent about {money(average.average)} a period here over the last{" "}
          {average.periods === 1 ? "period" : `${average.periods} periods`}.{" "}
          <Text style={styles.link} onPress={() => setAmount(String(Math.ceil(average.average / 100)))}>
            Use it
          </Text>
        </Text>
      ) : null}

      {creating ? (
        <View style={styles.newCategory}>
          <Field label="New category" value={newName} onChangeText={setNewName} placeholder="e.g. Bike EMI" />
          <View style={styles.field}>
            <Text style={styles.label}>Under</Text>
            <Choice
              value={newParent}
              title="Parent group for the new category"
              placeholder="Choose a group…"
              options={groups.map((g) => ({ value: g.id, label: g.name }))}
              onChange={setNewParent}
            />
          </View>
          <View style={styles.actions}>
            <Button
              label="Create category"
              small
              variant="ghost"
              disabled={busy || !newName.trim() || !newParent}
              onPress={() => void createCategory()}
            />
          </View>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          label={busy ? "Saving…" : "Add budget"}
          disabled={busy || !categoryId}
          onPress={() => void submit()}
        />
      </View>

      <Text style={styles.hint}>
        Fixed bill (rent, EMIs, school fees): paid once a period, so it shows due, paid or over instead of a pace. Carry
        unspent forward: money left at the end of a period is added to the next one; overspending is taken out of it.
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { marginTop: 12, padding: 14, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, },
  lead: { fontSize: 13, color: theme.dim },
  field: { marginTop: 12, gap: 6 },
  label: { marginBottom: 5, fontSize: 12, fontWeight: "600", color: theme.ink2 },
  link: { fontSize: 13, fontWeight: "600", color: theme.green },
  toggles: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 12 },
  check: { flexDirection: "row", alignItems: "center", gap: 8 },
  box: { width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: theme.line, textAlign: "center", lineHeight: 16, fontSize: 12, color: theme.card, backgroundColor: theme.card, },
  boxOn: { backgroundColor: theme.green, borderColor: theme.green },
  checkLabel: { fontSize: 13, color: theme.ink2 },
  newCategory: { marginTop: 6 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  hint: { marginTop: 10, fontSize: 12, color: theme.dim },
  error: { marginTop: 8, fontSize: 12, color: theme.danger },
});
