import { Pressable, StyleSheet, Text, View } from "react-native";

import { CHAT_MODELS } from "@gullak/core/sarvam/client";

import { theme } from "@/theme";

type Props = {
  model: string;
  onModel: (id: string) => void;
  disabled?: boolean;
};

/** Fast / Deep picker, the same choice Settings writes to. */
export default function ModelPicker({ model, onModel, disabled }: Props) {
  const current = CHAT_MODELS.find((m) => m.id === model);

  return (
    <View style={styles.wrap}>
      <View style={styles.switch}>
        {CHAT_MODELS.map((m) => {
          const on = m.id === model;
          return (
            <Pressable
              key={m.id}
              style={[styles.option, on && styles.optionOn]}
              onPress={() => onModel(m.id)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.name, on && styles.nameOn]}>{m.name}</Text>
            </Pressable>
          );
        })}
      </View>
      {current ? <Text style={styles.hint}>{current.hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  switch: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.sunken,
  },
  option: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  optionOn: { backgroundColor: theme.green },
  name: { fontSize: 13, fontWeight: "600", color: theme.ink2 },
  nameOn: { color: theme.card },
  hint: { flex: 1, fontSize: 11, color: theme.dim },
});
