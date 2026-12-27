import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import type { Account } from "@gullak/core/api";

import { theme } from "@/theme";

import AccountPicker from "./AccountPicker";

type Props = {
  accounts: Account[];
  busy: boolean;
  onPreview: (accountId: string, csv: string, filename: string) => void;
};

const SAMPLE = `Date,Narration,Withdrawal Amt.,Deposit Amt.,Closing Balance
01/11/2026,UPI/SWIGGY/4412/BANGALORE,412.00,,125000.00
02/11/2026,POS 4412 APOLLO PHARMACY,330.50,,124669.50
03/11/2026,UPI/BLINKIT/9981/GURGAON,1240.00,,123429.50
04/11/2026,NEFT CR ACME SOLUTIONS SALARY,,142000.00,265429.50
05/11/2026,UPI/UBER/7712/MUMBAI,268.00,,265161.50
06/11/2026,ACH DR NETFLIX,649.00,,264512.50
07/11/2026,IMPS/RAMESH KUMAR/9931,5000.00,,259512.50
08/11/2026,UPI/THIRD WAVE COFFEE/2210,320.00,,259192.50`;

export default function StatementForm({ accounts, busy, onPreview }: Props) {
  const [chosenAccount, setAccountId] = useState("");
  // Accounts arrive after mount, so default to the first one rather than freezing an empty choice.
  const accountId = chosenAccount || accounts[0]?.id || "";
  const [csv, setCsv] = useState("");
  const [filename, setFilename] = useState("");

  const rows = csv.trim() ? csv.trim().split(/\r?\n/).length - 1 : 0;

  return (
    <View style={styles.panel}>
      <View style={styles.head}>
        <Text style={styles.headTitle}>1 · Choose the statement</Text>
        <Text style={styles.headNote}>CSV only for now</Text>
      </View>

      <Text style={styles.label}>Account</Text>
      <AccountPicker accounts={accounts} value={accountId} onChange={setAccountId} />

      <Text style={styles.label}>Statement name</Text>
      <TextInput
        value={filename}
        onChangeText={setFilename}
        placeholder="pasted.csv"
        placeholderTextColor={theme.dim}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
      />

      <Text style={styles.label}>Statement CSV</Text>
      <TextInput
        value={csv}
        onChangeText={(text) => {
          setCsv(text);
          if (!filename) setFilename("pasted.csv");
        }}
        placeholder="Paste the CSV here, header row first"
        placeholderTextColor={theme.dim}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        textAlignVertical="top"
        style={[styles.input, styles.csv]}
      />
      <Text style={styles.hint}>
        {rows > 0 ? `${rows} ${rows === 1 ? "row" : "rows"} read` : "HDFC, ICICI, SBI, Axis and Kotak layouts are detected automatically."}
      </Text>

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setCsv(SAMPLE);
          setFilename("sample-hdfc.csv");
        }}
        style={styles.link}
      >
        <Text style={styles.linkText}>Load a sample statement</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        disabled={!csv.trim() || busy || !accountId}
        onPress={() => onPreview(accountId, csv, filename || "pasted.csv")}
        style={[styles.preview, (!csv.trim() || busy || !accountId) && styles.disabled]}
      >
        <Text style={styles.previewText}>{busy ? "Reading…" : "Preview import"}</Text>
      </Pressable>
      <Text style={styles.hint}>Nothing is written to the ledger until you commit the preview.</Text>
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
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  headTitle: { fontSize: 17, fontWeight: "700", color: theme.ink },
  headNote: { fontSize: 12, color: theme.dim },
  label: { marginTop: 14, marginBottom: 6, fontSize: 13, fontWeight: "600", color: theme.ink2 },
  input: {
    borderWidth: 1,
    borderColor: theme.line,
    borderRadius: theme.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: theme.paper,
    color: theme.ink,
    fontSize: 14,
  },
  csv: { minHeight: 180, fontSize: 13 },
  hint: { marginTop: 6, fontSize: 13, color: theme.dim },
  link: { marginTop: 8, alignSelf: "flex-start" },
  linkText: { fontSize: 13, fontWeight: "600", color: theme.green, textDecorationLine: "underline" },
  preview: {
    marginTop: 14,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  previewText: { fontSize: 15, fontWeight: "700", color: theme.card },
  disabled: { opacity: 0.45 },
});
