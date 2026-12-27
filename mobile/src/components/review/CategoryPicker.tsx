/**
 * Mobile stand-in for the web Combobox: a trigger that opens a searchable
 * sheet of leaf categories. Shared by the review queue and the import preview.
 */
import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import type { Category } from "@gullak/core/api";

import { theme } from "@/theme";

type Props = {
  categories: Category[];
  /** "" means no category chosen. */
  value: string;
  onChange: (id: string) => void;
  title?: string;
  emptyLabel?: string;
  disabled?: boolean;
};

export default function CategoryPicker({
  categories,
  value,
  onChange,
  title = "Choose a category",
  emptyLabel = "Uncategorised",
  disabled = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const current = useMemo(() => categories.find((c) => c.id === value), [categories, value]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? categories.filter((c) => c.name.toLowerCase().includes(q)) : categories;
  }, [categories, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const pick = (id: string) => {
    onChange(id);
    close();
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Category: ${current?.name ?? emptyLabel}`}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.trigger, disabled && styles.triggerOff]}
      >
        <Text numberOfLines={1} style={[styles.triggerText, !current && styles.triggerMuted]}>
          {current?.name ?? emptyLabel}
        </Text>
        <Text style={styles.caret}>▾</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.scrim}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close category picker" onPress={close} />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search categories"
              placeholderTextColor={theme.dim}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.search}
            />
            <FlatList
              data={shown}
              keyExtractor={(c) => c.id}
              keyboardShouldPersistTaps="handled"
              style={styles.list}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.option, item.id === value && styles.optionOn]}
                  onPress={() => pick(item.id)}
                >
                  <Text style={[styles.optionName, item.id === value && styles.optionNameOn]}>{item.name}</Text>
                  <Text style={styles.optionKind}>{item.kind}</Text>
                </Pressable>
              )}
              ListEmptyComponent={<Text style={styles.empty}>No category matches.</Text>}
            />
            <Pressable style={styles.clear} onPress={() => pick("")}>
              <Text style={styles.clearText}>{emptyLabel}</Text>
            </Pressable>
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
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  triggerOff: { backgroundColor: theme.sunken, borderColor: theme.lineSoft },
  triggerText: { flexShrink: 1, fontSize: 13, fontWeight: "600", color: theme.ink },
  triggerMuted: { color: theme.dim, fontWeight: "500" },
  caret: { fontSize: 11, color: theme.dim },
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: theme.scrim },
  sheet: {
    maxHeight: "75%",
    padding: 16,
    borderTopLeftRadius: theme.radius,
    borderTopRightRadius: theme.radius,
    backgroundColor: theme.card,
  },
  sheetTitle: { fontSize: 16, fontWeight: "700", color: theme.ink },
  search: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: theme.line,
    borderRadius: theme.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: theme.paper,
    color: theme.ink,
  },
  list: { marginTop: 10 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 6,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  optionOn: { borderColor: theme.green, backgroundColor: theme.greenSoft },
  optionName: { fontSize: 15, fontWeight: "600", color: theme.ink },
  optionNameOn: { color: theme.greenInk },
  optionKind: { fontSize: 12, color: theme.dim },
  empty: { paddingVertical: 12, fontSize: 13, color: theme.dim },
  clear: {
    marginTop: 6,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: theme.radiusSm,
    backgroundColor: theme.sunken,
  },
  clearText: { fontSize: 14, fontWeight: "600", color: theme.ink2 },
});
