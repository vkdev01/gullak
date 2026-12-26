import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAccounts } from "@gullak/core/hooks/useAccounts";
import { useCategories } from "@gullak/core/hooks/useCategories";
import { useImport } from "@gullak/core/hooks/useImport";

import ImportPreview from "@/components/import/ImportPreview";
import ImportResult from "@/components/import/ImportResult";
import StatementForm from "@/components/import/StatementForm";
import { theme } from "@/theme";

export default function ImportScreen() {
  const router = useRouter();
  const { accounts } = useAccounts();
  const { leaves } = useCategories();
  const importer = useImport();

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Import a statement</Text>
        <Text style={styles.intro}>
          Two phases, on purpose: the preview shows exactly what will be added, what is already in the ledger, and what
          the importer is unsure about. Nothing is written until you commit.
        </Text>

        {importer.error ? <Text style={styles.error}>{importer.error}</Text> : null}

        {importer.result ? (
          <ImportResult batch={importer.result} onReset={importer.reset} />
        ) : importer.preview ? (
          <ImportPreview
            preview={importer.preview}
            categories={leaves}
            decisions={importer.decisions}
            willImport={importer.willImport}
            busy={importer.busy}
            onCategory={importer.setCategory}
            onSkip={importer.skip}
            onCommit={() => void importer.commit()}
            onCancel={importer.reset}
          />
        ) : (
          <StatementForm
            accounts={accounts}
            busy={importer.busy}
            onPreview={(accountId, csv, filename) => void importer.runPreview(accountId, csv, filename)}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.paper },
  topBar: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  back: { alignSelf: "flex-start", paddingVertical: 6, paddingRight: 12 },
  backText: { fontSize: 15, fontWeight: "600", color: theme.green },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "700", color: theme.ink },
  intro: { marginTop: 6, fontSize: 14, color: theme.ink2, lineHeight: 20 },
  error: { marginTop: 12, fontSize: 13, color: theme.danger },
});
