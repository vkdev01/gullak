import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import type { Account } from "@gullak/core/api";
import { ACCOUNT_TYPE_LABEL } from "@gullak/core/flows";
import { money, shortDate } from "@gullak/core/format";
import { useQuickAdd, type QuickAddInput } from "@gullak/core/hooks/useQuickAdd";

import { Button, Choice } from "@/components/money/ui";
import { theme } from "@/theme";

type Props = {
  accounts: Account[];
  preferredAccountId?: string;
  onAdd: (input: QuickAddInput & { accountId: string }) => Promise<void>;
};

/** "450 petrol, full tank #car — or +85000 salary for money in": one line, parsed as you type. */
export default function QuickAddBar({ accounts, preferredAccountId, onAdd }: Props) {
  const router = useRouter();
  const spending = accounts.filter((a) => a.kind !== "investment");
  const [chosen, setChosen] = useState("");
  const accountId = chosen || preferredAccountId || spending[0]?.id || accounts[0]?.id || "";
  const { draft, setDraft, parsed, submit, submitting, ready, error } = useQuickAdd((input) =>
    onAdd({ ...input, accountId }),
  );

  if (accounts.length === 0) {
    return (
      <View style={styles.blocked}>
        <Text style={styles.blockedText}>
          Add an account before recording money in or out — every row belongs to one.
        </Text>
        <Text style={styles.link} onPress={() => router.push("/accounts")}>
          Add your bank account →
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="450 petrol, full tank #car — or +85000 salary"
          placeholderTextColor={theme.dim}
          autoCapitalize="none"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
          style={styles.input}
        />
        <Button label={submitting ? "Adding…" : "Add"} small disabled={!ready || submitting || !accountId} onPress={() => void submit()} />
      </View>

      <View style={styles.account}>
        <Choice
          value={accountId}
          title="Account for the new row"
          placeholder="Pick an account"
          options={accounts.map((a) => ({
            value: a.id,
            label: a.name,
            hint: a.kind === "investment" ? ACCOUNT_TYPE_LABEL[a.type] ?? a.type : undefined,
          }))}
          onChange={setChosen}
        />
      </View>

      {error ? (
        <Text style={styles.error}>Could not add it: {error}</Text>
      ) : draft.trim() ? (
        <View style={styles.preview}>
          {parsed.amount ? (
            <Text style={styles.previewAmount}>
              {parsed.direction === "credit" ? "+" : "−"}
              {money(parsed.amount)}
            </Text>
          ) : (
            <Text style={styles.missing}>no amount yet</Text>
          )}
          <Text style={styles.previewText}>{parsed.direction === "credit" ? "money in" : "money out"}</Text>
          {parsed.hasName ? (
            <Text style={styles.previewText}>{parsed.merchant}</Text>
          ) : (
            <Text style={styles.missing}>
              add a name, e.g. {parsed.amount ? `${parsed.amount / 100} rent` : "450 petrol"}
            </Text>
          )}
          <Text style={styles.previewText}>{shortDate(parsed.date)}</Text>
          {parsed.note ? <Text style={styles.previewNote}>“{parsed.note}”</Text> : null}
          {parsed.tags.map((tag) => (
            <Text key={tag} style={styles.previewTag}>
              #{tag}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 12, gap: 6 },
  bar: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: theme.line, borderRadius: theme.radiusSm, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: theme.ink, backgroundColor: theme.card, },
  account: { marginTop: 2 },
  blocked: { marginTop: 12, padding: 12, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.clay, backgroundColor: theme.claySoft, gap: 4, },
  blockedText: { fontSize: 13, color: theme.clayInk },
  link: { fontSize: 13, fontWeight: "600", color: theme.green },
  preview: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, padding: 10, borderRadius: theme.radiusSm, backgroundColor: theme.sunken, },
  previewAmount: { fontSize: 13, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  previewText: { fontSize: 12, color: theme.ink2 },
  previewNote: { fontSize: 12, color: theme.dim, fontStyle: "italic" },
  previewTag: { fontSize: 12, fontWeight: "600", color: theme.greenInk },
  missing: { fontSize: 12, color: theme.clayInk },
  error: { fontSize: 12, color: theme.danger },
});
