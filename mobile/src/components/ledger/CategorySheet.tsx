import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import type { Category } from "@gullak/core/api";

import { theme } from "@/theme";

type Props = {
  visible: boolean;
  categories: Category[];
  value: string | null;
  onPick: (categoryId: string) => void;
  onClose: () => void;
};

/** The web's CategoryPicker as a bottom sheet: leaf categories grouped under their parent. */
export default function CategorySheet({ visible, categories, value, onPick, onClose }: Props) {
  const leaves = categories.filter((c) => c.parent_id);
  const parentName = (parentId: string | null) => categories.find((c) => c.id === parentId)?.name ?? "";

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <Text style={styles.title}>Category</Text>
          <ScrollView>
            <Pressable
              style={[styles.option, !value && styles.optionOn]}
              onPress={() => {
                onPick("");
                onClose();
              }}
            >
              <Text style={styles.optionLabel}>Uncategorised</Text>
            </Pressable>
            {leaves.map((category) => (
              <Pressable
                key={category.id}
                style={[styles.option, category.id === value && styles.optionOn]}
                onPress={() => {
                  onPick(category.id);
                  onClose();
                }}
              >
                <View style={styles.optionRow}>
                  <Text style={styles.optionLabel}>{category.name}</Text>
                  <Text style={styles.optionHint}>{parentName(category.parent_id)}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: theme.scrim },
  sheet: {
    maxHeight: "70%",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopLeftRadius: theme.radius,
    borderTopRightRadius: theme.radius,
    backgroundColor: theme.card,
  },
  title: { marginBottom: 8, fontSize: 13, fontWeight: "700", color: theme.dim },
  option: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: theme.radiusSm,
    borderBottomWidth: 1,
    borderBottomColor: theme.lineSoft,
  },
  optionOn: { backgroundColor: theme.greenSoft },
  optionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  optionLabel: { fontSize: 15, color: theme.ink },
  optionHint: { fontSize: 12, color: theme.dim },
});
