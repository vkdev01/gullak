import { useState, type ReactNode } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type DimensionValue,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";

import { theme } from "@/theme";

/** Width for a bar fill, clamped to 0–100%. */
const pct = (n: number): DimensionValue => `${Math.max(0, Math.min(n, 100))}%`;

export type ChoiceOption = { value: string; label: string; hint?: string };

export function Button({
  label,
  onPress,
  variant = "primary",
  small = false,
  disabled = false,
}: {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "ghost";
  small?: boolean;
  disabled?: boolean;
}) {
  const ghost = variant === "ghost";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        ghost && styles.buttonGhost,
        disabled && styles.buttonOff,
        pressed && styles.buttonPressed,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          small && styles.buttonTextSmall,
          ghost && styles.buttonTextGhost,
          disabled && styles.buttonTextOff,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Card({
  children,
  style,
  padded = true,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  return <View style={[styles.card, padded && styles.cardPadded, style]}>{children}</View>;
}

export function SectionHead({ title, right, onRight }: { title: string; right?: string; onRight?: () => void }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {right ? (
        onRight ? (
          <Pressable onPress={onRight} hitSlop={6} accessibilityRole="button">
            <Text style={styles.sectionRight}>{right}</Text>
          </Pressable>
        ) : (
          <Text style={styles.sectionRight}>{right}</Text>
        )
      ) : null}
    </View>
  );
}

export function StackHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <View style={styles.stackHead}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.stackBack}>‹</Text>
        </Pressable>
      ) : null}
      <Text style={styles.stackTitle}>{title}</Text>
    </View>
  );
}

export function Bar({ value, tone = theme.green }: { value: number; tone?: string }) {
  return (
    <View style={styles.bar}>
      <View style={[styles.barFill, { width: pct(value), backgroundColor: tone }]} />
    </View>
  );
}

/** Money spent against time elapsed: the fill is spend, the marker is today. */
export function PaceBar({ usedPct, elapsedPct, tone = theme.green }: { usedPct: number; elapsedPct: number; tone?: string }) {
  return (
    <View style={styles.paceTrack}>
      <View style={[styles.barFill, { width: pct(usedPct), backgroundColor: tone }]} />
      <View style={[styles.paceMark, { left: pct(elapsedPct) }]} />
    </View>
  );
}

export function Field({ label, ...rest }: { label: string } & Omit<TextInputProps, "style">) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput {...rest} placeholderTextColor={rest.placeholderTextColor ?? theme.dim} style={styles.input} />
    </View>
  );
}

/** A single select as a sheet: the web's Select, without a picker dependency. */
export function Choice({
  value,
  options,
  onChange,
  title,
  placeholder = "Choose…",
}: {
  value: string;
  options: ChoiceOption[];
  onChange: (value: string) => void;
  title?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={styles.choice}
      >
        <Text style={[styles.choiceValue, !current && styles.choicePlaceholder]} numberOfLines={1}>
          {current?.label ?? placeholder}
        </Text>
        <Text style={styles.choiceChevron}>▾</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>{title ?? "Choose"}</Text>
            <ScrollView>
              {options.map((option) => (
                <Pressable
                  key={option.value}
                  style={[styles.option, option.value === value && styles.optionOn]}
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  <View style={styles.optionRow}>
                    <Text style={styles.optionLabel}>{option.label}</Text>
                    {option.hint ? <Text style={styles.optionHint}>{option.hint}</Text> : null}
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, },
  cardPadded: { padding: 14 },

  button: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: theme.radiusSm, backgroundColor: theme.green, },
  buttonSmall: { paddingHorizontal: 12, paddingVertical: 7 },
  buttonGhost: { backgroundColor: "transparent", borderWidth: 1, borderColor: theme.line },
  buttonOff: { opacity: 0.5 },
  buttonPressed: { opacity: 0.75 },
  buttonText: { fontSize: 15, fontWeight: "600", color: theme.card },
  buttonTextSmall: { fontSize: 13 },
  buttonTextGhost: { color: theme.greenInk },
  buttonTextOff: { opacity: 0.7 },

  sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: 8, },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: theme.ink },
  sectionRight: { fontSize: 12, fontWeight: "600", color: theme.green },

  stackHead: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  stackBack: { fontSize: 26, lineHeight: 28, color: theme.green, fontWeight: "600" },
  stackTitle: { fontSize: 24, fontWeight: "700", color: theme.ink },

  bar: { height: 8, borderRadius: 4, backgroundColor: theme.sunken, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4, backgroundColor: theme.green },
  paceTrack: { height: 8, borderRadius: 4, backgroundColor: theme.sunken, overflow: "hidden" },
  paceMark: { position: "absolute", top: 0, bottom: 0, width: 2, marginLeft: -1, backgroundColor: theme.ink, opacity: 0.55, },

  field: { marginTop: 12 },
  fieldLabel: { marginBottom: 5, fontSize: 12, fontWeight: "600", color: theme.ink2 },
  input: { borderWidth: 1, borderColor: theme.line, borderRadius: theme.radiusSm, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: theme.ink, backgroundColor: theme.card, },

  choice: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 9, borderRadius: theme.radiusSm, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, },
  choiceValue: { flex: 1, fontSize: 14, color: theme.ink },
  choicePlaceholder: { color: theme.dim },
  choiceChevron: { marginLeft: 8, fontSize: 12, color: theme.dim },

  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: theme.scrim },
  sheet: { maxHeight: "70%", paddingHorizontal: 14, paddingTop: 12, paddingBottom: 24, borderTopLeftRadius: theme.radius, borderTopRightRadius: theme.radius, backgroundColor: theme.card, },
  sheetTitle: { marginBottom: 8, fontSize: 13, fontWeight: "700", color: theme.dim },
  option: { paddingVertical: 12, paddingHorizontal: 10, borderRadius: theme.radiusSm, borderBottomWidth: 1, borderBottomColor: theme.lineSoft, },
  optionOn: { backgroundColor: theme.greenSoft },
  optionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  optionLabel: { flex: 1, fontSize: 15, color: theme.ink },
  optionHint: { marginLeft: 10, fontSize: 12, color: theme.dim },
});
