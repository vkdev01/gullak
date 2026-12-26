import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { api, type Account } from "@gullak/core/api";
import { ACCOUNT_TYPE_LABEL } from "@gullak/core/flows";
import { money, parseRupees, shortDate, todayISO } from "@gullak/core/format";

import { ledgerRoute } from "@/components/ledger/links";
import RemoveAccount from "@/components/money/RemoveAccount";
import { Bar, Button, Choice, Field } from "@/components/money/ui";
import { theme } from "@/theme";

type Action = "add" | "contribute" | "withdraw" | "value" | "edit" | null;

type Props = { account: Account; spendingAccounts: Account[]; onChanged: () => void };

function maturityText(iso: string): string {
  const days = Math.round((new Date(`${iso}T00:00:00`).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return `matured ${shortDate(iso)}`;
  if (days < 60) return `matures in ${days} days`;
  return `matures ${new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`;
}

/** One savings or investment account: its value, its monthly instalment, and the money moves that touch it. */
export default function SavingsCard({ account, spendingAccounts, onChanged }: Props) {
  const router = useRouter();
  const [action, setAction] = useState<Action>(null);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [other, setOther] = useState(spendingAccounts[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [details, setDetails] = useState({
    description: account.description ?? "",
    rate: account.interest_rate?.toString() ?? "",
    maturity: account.maturity_date ?? "",
    monthly: account.monthly_amount ? String(account.monthly_amount / 100) : "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const monthly = account.monthly_amount ?? 0;
  const paid = account.contributed_this_period ?? 0;
  const value = account.value ?? account.balance;

  function open(next: Action) {
    setAction(action === next ? null : next);
    setAmount("");
    setNote("");
    setError(null);
  }

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    try {
      await work();
      setAction(null);
      setError(null);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (action === "edit") {
      return run(() =>
        api.updateAccount(account.id, {
          description: details.description.trim(),
          interest_rate: details.rate ? Number(details.rate) : null,
          maturity_date: details.maturity || null,
          monthly_amount: details.monthly ? parseRupees(details.monthly) : null,
        }),
      );
    }
    const paise = parseRupees(amount);
    if (!paise) {
      setError("Enter an amount above zero");
      return;
    }
    if (action === "value") return run(() => api.updateAccount(account.id, { current_value: paise }));
    if (action === "contribute") {
      return run(() =>
        api.createTransaction({
          account_id: account.id,
          amount: paise,
          direction: "credit",
          occurred_at: date,
          merchant: `${ACCOUNT_TYPE_LABEL[account.type] ?? "Savings"} contribution`,
          note,
        }),
      );
    }
    if (!other) {
      setError("Pick the account the money comes from or goes to");
      return;
    }
    const [from, to] = action === "add" ? [other, account.id] : [account.id, other];
    return run(() => api.transfer({ from_account_id: from, to_account_id: to, amount: paise, occurred_at: date, note }));
  }

  const HELP: Record<string, string> = {
    add: "Moves money from your bank: counted as saved, never as spending.",
    contribute: "Money that never passed through your bank, like EPF from salary.",
    withdraw: "Moves money back to your bank: not income, just your own money returning.",
    value: "Market value for funds, stocks, NPS or gold. The gain is the value minus what you put in.",
    edit: "Terms and purpose. The monthly amount drives “savings still due” on the dashboard.",
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.name}>{account.name}</Text>
          <Text style={styles.meta}>
            {ACCOUNT_TYPE_LABEL[account.type] ?? account.type}
            {account.institution ? ` · ${account.institution}` : ""}
            {account.interest_rate != null ? ` · ${account.interest_rate}% a year` : ""}
            {account.maturity_date ? ` · ${maturityText(account.maturity_date)}` : ""}
          </Text>
        </View>
        <View style={styles.valueBox}>
          <Text style={styles.value}>{money(value)}</Text>
          {account.gain != null ? (
            <Text style={[styles.gain, account.gain < 0 && styles.down]}>
              {account.gain >= 0 ? "+" : ""}
              {money(account.gain)} on {money(account.balance)} put in
            </Text>
          ) : (
            <Text style={styles.meta}>put in, net of withdrawals</Text>
          )}
        </View>
      </View>

      {account.description ? <Text style={styles.meta}>{account.description}</Text> : null}

      {monthly > 0 ? (
        <View style={styles.instalment}>
          <Bar value={(paid / monthly) * 100} />
          <Text style={styles.meta}>
            {money(paid)} of {money(monthly)} this period
            {paid < monthly ? ` · ${money(monthly - paid)} still due` : " · done"}
          </Text>
        </View>
      ) : null}

      {account.value_as_of ? <Text style={styles.meta}>Value updated {shortDate(account.value_as_of)}</Text> : null}

      <View style={styles.actions}>
        <Button label="Add money" small variant="ghost" onPress={() => open("add")} />
        <Button label="Record contribution" small variant="ghost" onPress={() => open("contribute")} />
        <Button label="Withdraw" small variant="ghost" onPress={() => open("withdraw")} />
        <Button label="Update value" small variant="ghost" onPress={() => open("value")} />
        <Button label="Details" small variant="ghost" onPress={() => open("edit")} />
        <Pressable onPress={() => router.push(ledgerRoute({ account: account.id, when: "all" }))} hitSlop={6}>
          <Text style={styles.link}>Rows</Text>
        </Pressable>
      </View>

      {action ? (
        <View style={styles.panel}>
          {action === "edit" ? (
            <>
              <Field
                label="Interest / return (% a year)"
                value={details.rate}
                keyboardType="decimal-pad"
                onChangeText={(v) => setDetails({ ...details, rate: v })}
              />
              <Field
                label="Matures on"
                value={details.maturity}
                placeholder="YYYY-MM-DD"
                onChangeText={(v) => setDetails({ ...details, maturity: v })}
              />
              <Field
                label="Every period (₹)"
                value={details.monthly}
                keyboardType="decimal-pad"
                onChangeText={(v) => setDetails({ ...details, monthly: v })}
              />
              <Field
                label="Description"
                value={details.description}
                onChangeText={(v) => setDetails({ ...details, description: v })}
              />
            </>
          ) : (
            <>
              <Field
                label={action === "value" ? "Worth today (₹)" : "Amount (₹)"}
                value={amount}
                keyboardType="decimal-pad"
                onChangeText={setAmount}
              />
              {action === "add" || action === "withdraw" ? (
                <View style={styles.field}>
                  <Text style={styles.label}>{action === "add" ? "From" : "Into"}</Text>
                  <Choice
                    value={other}
                    title={action === "add" ? "Take the money from" : "Put the money into"}
                    placeholder="Add a bank account first"
                    options={spendingAccounts.map((a) => ({ value: a.id, label: a.name }))}
                    onChange={setOther}
                  />
                </View>
              ) : null}
              {action !== "value" ? (
                <>
                  <Field label="On" value={date} placeholder="YYYY-MM-DD" onChangeText={setDate} />
                  <Field
                    label="Note"
                    value={note}
                    placeholder={action === "contribute" ? "e.g. Oct payslip: employee + employer share" : "optional"}
                    onChangeText={setNote}
                  />
                </>
              ) : null}
            </>
          )}
          <Text style={styles.help}>{HELP[action]}</Text>
          <View style={styles.actions}>
            <Button label={busy ? "Saving…" : "Save"} small disabled={busy} onPress={() => void submit()} />
            <Button label="Cancel" small variant="ghost" onPress={() => setAction(null)} />
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        </View>
      ) : null}

      <View style={styles.removeRow}>
        <RemoveAccount account={account} onDone={onChanged} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 10, padding: 12, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, gap: 6 },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  headText: { flex: 1 },
  name: { fontSize: 15, fontWeight: "700", color: theme.ink },
  meta: { marginTop: 2, fontSize: 12, color: theme.dim },
  valueBox: { alignItems: "flex-end", maxWidth: "45%" },
  value: { fontSize: 17, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  gain: { marginTop: 2, fontSize: 11, color: theme.greenInk, textAlign: "right" },
  down: { color: theme.danger },
  instalment: { gap: 4, marginTop: 4 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 8 },
  link: { fontSize: 13, fontWeight: "600", color: theme.green },
  panel: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: theme.lineSoft },
  field: { marginTop: 12 },
  label: { marginBottom: 5, fontSize: 12, fontWeight: "600", color: theme.ink2 },
  help: { marginTop: 10, fontSize: 12, color: theme.dim },
  error: { fontSize: 12, color: theme.danger },
  removeRow: { marginTop: 8 },
});
