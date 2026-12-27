import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCategories } from "@gullak/core/hooks/useCategories";
import { CONFIDENT, unknownRows, useReview } from "@gullak/core/hooks/useReview";
import { useSarvamKey } from "@gullak/core/hooks/useSarvamKey";

import ReviewQueue from "@/components/review/ReviewQueue";
import { theme } from "@/theme";

export default function ReviewScreen() {
  const router = useRouter();
  const { leaves } = useCategories();
  const review = useReview();
  const { apiKey } = useSarvamKey();

  const unknown = unknownRows(review.rows, review.suggestions).length;
  const confident = review.rows.filter((r) => (review.suggestions[r.id]?.confidence ?? 0) >= CONFIDENT).length;

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => void review.reload()} style={styles.refresh}>
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Review queue</Text>
        <Text style={styles.intro}>
          Proposed entries and rows nothing could categorise with confidence. Nothing here is final until you confirm
          it.
        </Text>

        {review.error ? <Text style={styles.error}>{review.error}</Text> : null}

        {(unknown > 0 || confident > 0) && review.rows.length > 0 ? (
          <View style={styles.sarvam}>
            <Text style={styles.sarvamTitle}>Categorise with Sarvam</Text>
            <Text style={styles.sarvamHint}>
              Sends these merchant names and descriptions to Sarvam 105B. You still confirm every suggestion.
            </Text>
            {apiKey ? (
              <View style={styles.sarvamRow}>
                {unknown > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={review.busy}
                    onPress={() => void review.suggest(apiKey, leaves)}
                    style={[styles.sarvamButton, review.busy && styles.disabled]}
                  >
                    <Text style={styles.sarvamButtonText}>
                      {review.busy ? "Working…" : `Suggest categories for ${unknown}`}
                    </Text>
                  </Pressable>
                ) : null}
                {confident > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={review.busy}
                    onPress={() => void review.acceptConfident()}
                    style={[styles.sarvamGhost, review.busy && styles.disabled]}
                  >
                    <Text style={styles.sarvamGhostText}>Accept {confident} confident</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <Text style={styles.sarvamHint}>Add a Sarvam key in Settings to get suggestions for these rows.</Text>
            )}
          </View>
        ) : null}

        {review.loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={theme.green} />
            <Text style={styles.loadingText}>Loading the queue…</Text>
          </View>
        ) : (
          <ReviewQueue
            rows={review.rows}
            categories={leaves}
            selected={review.selected}
            suggestions={review.suggestions}
            busy={review.busy}
            onToggle={review.toggle}
            onToggleAll={review.toggleAll}
            onAssign={(categoryId, ids) => void review.assign(categoryId, ids)}
            onDiscard={(id) => void review.discard(id)}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.paper },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  back: { paddingVertical: 6, paddingRight: 12 },
  backText: { fontSize: 15, fontWeight: "600", color: theme.green },
  refresh: { paddingVertical: 6, paddingLeft: 12 },
  refreshText: { fontSize: 14, fontWeight: "600", color: theme.dim },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "700", color: theme.ink },
  intro: { marginTop: 6, fontSize: 14, color: theme.ink2, lineHeight: 20 },
  error: { marginTop: 12, fontSize: 13, color: theme.danger },
  sarvam: {
    marginTop: 16,
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.butterSoft,
  },
  sarvamTitle: { fontSize: 15, fontWeight: "700", color: theme.butterInk },
  sarvamHint: { marginTop: 4, fontSize: 13, color: theme.butterInk, lineHeight: 19 },
  sarvamRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  sarvamButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  sarvamButtonText: { fontSize: 13, fontWeight: "600", color: theme.card },
  sarvamGhost: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  sarvamGhostText: { fontSize: 13, fontWeight: "600", color: theme.ink2 },
  disabled: { opacity: 0.45 },
  loading: { marginTop: 24, alignItems: "center" },
  loadingText: { marginTop: 8, fontSize: 13, color: theme.dim },
});
