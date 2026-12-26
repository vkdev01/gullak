import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";

import type { Account } from "@gullak/core/api";

import { theme } from "@/theme";

type Props = {
  accounts: Account[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
};

/** The account a statement belongs to. A trigger that opens the list of accounts. */
export default function AccountPicker({ accounts, value, onChange, disabled = false }: Props) {
  const [open, setOpen] = useState(false);
  const current = accounts.find((a) => a.id === value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Account: ${current?.name ?? "none chosen"}`}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.trigger, disabled && styles.triggerOff]}
      >
        <Text numberOfLines={1} style={[styles.triggerText, !current && styles.triggerMuted]}>
          {current?.name ?? "Add an account first"}
        </Text>
        <Text style={styles.caret}>▾</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.scrim}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close account picker" onPress={() => setOpen(false)} />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Statement belongs to</Text>
            <FlatList
              data={accounts}
              keyExtractor={(a) => a.id}
              style={styles.list}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.option, item.id === value && styles.optionOn]}
                  onPress={() => {
                    onChange(item.id);
                    setOpen(false);
                  }}
                >
                  <Text style={[styles.optionName, item.id === value && styles.optionNameOn]}>{item.name}</Text>
                  <Text style={styles.optionMeta}>
                    {[item.institution, item.masked_number].filter(Boolean).join(" · ") || item.type}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={<Text style={styles.empty}>No accounts yet.</Text>}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  triggerOff: { backgroundColor: theme.sunken },
  triggerText: { flexShrink: 1, fontSize: 15, fontWeight: "600", color: theme.ink },
  triggerMuted: { color: theme.dim, fontWeight: "500" },
  caret: { fontSize: 11, color: theme.dim },
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: theme.scrim },
  sheet: {
    maxHeight: "70%",
    padding: 16,
    borderTopLeftRadius: theme.radius,
    borderTopRightRadius: theme.radius,
    backgroundColor: theme.card,
  },
  sheetTitle: { fontSize: 16, fontWeight: "700", color: theme.ink },
  list: { marginTop: 10 },
  option: {
    padding: 12,
    marginBottom: 6,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  optionOn: { borderColor: theme.green, backgroundColor: theme.greenSoft },
  optionName: { fontSize: 15, fontWeight: "600", color: theme.ink },
  optionNameOn: { color: theme.greenInk },
  optionMeta: { marginTop: 2, fontSize: 12, color: theme.dim },
  empty: { paddingVertical: 12, fontSize: 13, color: theme.dim },
});
