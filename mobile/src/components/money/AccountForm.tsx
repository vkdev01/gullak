import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { api, type Account } from "@gullak/core/api";
import { ACCOUNT_TYPE_LABEL, INVESTMENT_TYPES, SPENDING_TYPES, isInvestment } from "@gullak/core/flows";
import { parseRupees } from "@gullak/core/format";

import { Button, Choice, Field } from "@/components/money/ui";
import { theme } from "@/theme";

const HINTS: Record<string, string> = {
  fd: "Lump sum locked for a term. Add the rate and maturity date.",
  rd: "A fixed amount every month. Set the monthly amount so missed instalments show as due.",
  ppf: "15-year account; up to ₹1.5 lakh a year. Set a monthly amount if you contribute regularly.",
  epf: "Comes out of salary before it reaches the bank. Record each contribution from the payslip.",
  nps: "Pension account. Update the value from the CRA statement now and then.",
  mutual_fund: "SIPs or lump sums. Set the SIP amount, and update the value from your app.",
  stocks: "Demat holdings. Record money moved in, and update the market value.",
  gold: "Physical, digital or sovereign gold bonds.",
  other_investment: "Anything else you are setting aside.",
};

type Props = { kind: "spending" | "investment"; onCreated: (account: Account) => void };

/** Add a bank account, card, cash, wallet — or a savings / investment account. */
export default function AccountForm({ kind, onCreated }: Props) {
  const types: readonly string[] = kind === "investment" ? INVESTMENT_TYPES : SPENDING_TYPES;
  const [type, setType] = useState<string>(types[0]);
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [opening, setOpening] = useState("");
  const [description, setDescription] = useState("");
  const [rate, setRate] = useState("");
  const [maturity, setMaturity] = useState("");
  const [monthly, setMonthly] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const investment = isInvestment(type);

  async function submit() {
    if (!name.trim()) {
      setError("Give the account a name");
      return;
    }
    setBusy(true);
    try {
      const made = await api.createAccount({
        name: name.trim(),
        type,
        institution: institution.trim(),
        opening_balance: opening ? parseRupees(opening) ?? 0 : 0,
        description: description.trim(),
        interest_rate: investment && rate ? Number(rate) : null,
        maturity_date: investment && maturity ? maturity : null,
        monthly_amount: investment && monthly ? parseRupees(monthly) : null,
      });
      onCreated(made);
      setName("");
      setInstitution("");
      setOpening("");
      setDescription("");
      setRate("");
      setMaturity("");
      setMonthly("");
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.form}>
      <Text style={styles.title}>
        {kind === "investment" ? "Add a savings or investment account" : "Add an account"}
      </Text>

      <View style={styles.field}>
        <Text style={styles.label}>Type</Text>
        <Choice
          value={type}
          title="Account type"
          options={types.map((t) => ({ value: t, label: ACCOUNT_TYPE_LABEL[t] ?? t }))}
          onChange={setType}
        />
      </View>

      <Field
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder={investment ? "SBI RD — car fund" : "HDFC Savings"}
      />
      <Field
        label="Bank or provider"
        value={institution}
        onChangeText={setInstitution}
        placeholder="optional"
      />
      <Field
        label={investment ? "Already in it (₹)" : "Balance today (₹)"}
        value={opening}
        onChangeText={setOpening}
        keyboardType="decimal-pad"
        placeholder="0"
      />

      {investment ? (
        <>
          <Field
            label="Interest / return (% a year)"
            value={rate}
            onChangeText={setRate}
            keyboardType="decimal-pad"
            placeholder="e.g. 7.1"
          />
          <Field label="Matures on" value={maturity} onChangeText={setMaturity} placeholder="YYYY-MM-DD" />
          <Field
            label="Every period (₹)"
            value={monthly}
            onChangeText={setMonthly}
            keyboardType="decimal-pad"
            placeholder="RD / SIP amount"
          />
        </>
      ) : null}

      <Field
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder={investment ? "What is it for? e.g. down payment for a car in 2028" : "optional"}
      />

      {investment && HINTS[type] ? <Text style={styles.hint}>{HINTS[type]}</Text> : null}

      <View style={styles.foot}>
        <Button label={busy ? "Saving…" : "Add account"} disabled={busy || !name.trim()} onPress={() => void submit()} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { marginTop: 12, padding: 14, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, },
  title: { fontSize: 15, fontWeight: "700", color: theme.ink },
  field: { marginTop: 12 },
  label: { marginBottom: 5, fontSize: 12, fontWeight: "600", color: theme.ink2 },
  hint: { marginTop: 10, fontSize: 12, color: theme.dim },
  foot: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 14 },
  error: { fontSize: 12, color: theme.danger },
});
