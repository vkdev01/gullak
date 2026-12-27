import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { ASK_STORAGE } from "@gullak/core/hooks/useAgent";
import { storage } from "@gullak/core/storage";

import { theme } from "@/theme";

/** Hands a question from the dashboard to the assistant tab. */
export default function AskBar() {
  const router = useRouter();
  const [question, setQuestion] = useState("");

  function ask() {
    const trimmed = question.trim();
    if (trimmed) storage.setItem(ASK_STORAGE, trimmed);
    setQuestion("");
    router.push("/");
  }

  return (
    <View style={styles.bar}>
      <Text style={styles.icon}>✦</Text>
      <TextInput
        value={question}
        onChangeText={setQuestion}
        placeholder="Ask Gullak in any language — Is mahine kitna bacha?"
        placeholderTextColor={theme.dim}
        style={styles.input}
        returnKeyType="send"
        onSubmitEditing={ask}
      />
      <Pressable style={styles.button} onPress={ask}>
        <Text style={styles.buttonText}>Ask</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  icon: { fontSize: 14, color: theme.green },
  input: { flex: 1, paddingHorizontal: 8, paddingVertical: 6, fontSize: 14, color: theme.ink },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  buttonText: { color: theme.card, fontWeight: "600", fontSize: 13 },
});
