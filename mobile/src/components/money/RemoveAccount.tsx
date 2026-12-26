import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { api, type Account } from "@gullak/core/api";

import { Button } from "@/components/money/ui";
import { theme } from "@/theme";

/** Remove an account: one made by mistake is deleted, one with history is archived (its rows stay). */
export default function RemoveAccount({ account, onDone }: { account: Account; onDone: () => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await api.removeAccount(account.id);
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  if (!asking) {
    return (
      <Pressable onPress={() => setAsking(true)} hitSlop={8} accessibilityRole="button">
        <Text style={styles.trigger}>Remove</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.confirm}>
      <Text style={styles.ask}>
        Remove {account.name}? Accounts with history are archived, not erased.
      </Text>
      <View style={styles.row}>
        <Button label={busy ? "Removing…" : "Yes, remove"} small disabled={busy} onPress={() => void remove()} />
        <Button label="Keep" small variant="ghost" disabled={busy} onPress={() => setAsking(false)} />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: { fontSize: 12, fontWeight: "600", color: theme.danger },
  confirm: { flex: 1, gap: 8, padding: 10, borderRadius: theme.radiusSm, backgroundColor: theme.claySoft },
  ask: { fontSize: 12, color: theme.clayInk },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  error: { fontSize: 12, color: theme.danger },
});
