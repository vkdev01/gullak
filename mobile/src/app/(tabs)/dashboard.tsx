import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useDashboard } from "@gullak/core/hooks/useDashboard";

import AskBar from "@/components/dashboard/AskBar";
import BudgetStrip from "@/components/dashboard/BudgetStrip";
import DueSoon from "@/components/dashboard/DueSoon";
import GoalsRail from "@/components/dashboard/GoalsRail";
import HeroCard from "@/components/dashboard/HeroCard";
import InsightList from "@/components/dashboard/InsightList";
import Nudges from "@/components/dashboard/Nudges";
import SetupChecklist from "@/components/dashboard/SetupChecklist";
import SpendChart from "@/components/dashboard/SpendChart";
import StatTiles from "@/components/dashboard/StatTiles";
import WhereItWent from "@/components/dashboard/WhereItWent";
import { Button, Card } from "@/components/money/ui";
import { theme } from "@/theme";

export default function DashboardScreen() {
  const router = useRouter();
  const { dashboard, loading, error, reload } = useDashboard();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  }, [reload]);

  if (error) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.page}>
          <Text style={styles.title}>Something went wrong loading this page</Text>
          <Text style={styles.mono}>{error}</Text>
          <Text style={styles.muted}>
            The app could not reach the API. Check EXPO_PUBLIC_API_URL and that the FastAPI service in api/ is running.
          </Text>
          <View style={styles.errorActions}>
            <Button label="Try again" onPress={() => void reload()} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (loading || !dashboard) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.page}>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.sub}>Loading your period…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isEmpty = dashboard.spent === 0 && dashboard.income === 0;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.page}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={theme.green} />}
      >
        <View style={styles.topline}>
          <View style={styles.toplineText}>
            <Text style={styles.title}>Dashboard</Text>
            <Text style={styles.sub}>
              {dashboard.period_label} · {dashboard.days_left} days left
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Button label="Import a statement" variant="ghost" small onPress={() => router.push("/import")} />
          <Button label="Open the ledger" small onPress={() => router.push("/ledger")} />
        </View>

        {isEmpty ? (
          <Card>
            <Text style={styles.banner}>
              This period is empty. Import a statement or load demo data on the ledger to see the dashboard with real
              numbers.
            </Text>
          </Card>
        ) : null}

        <AskBar />

        <View style={styles.block}>
          <StatTiles data={dashboard} />
        </View>

        <HeroCard data={dashboard} />
        <SetupChecklist data={dashboard} />
        <SpendChart data={dashboard} />
        <GoalsRail data={dashboard} />
        <DueSoon data={dashboard} />
        <WhereItWent data={dashboard} />
        <BudgetStrip data={dashboard} />
        <Nudges data={dashboard} />
        <InsightList data={dashboard} />

        <View style={styles.footerLinks}>
          <Button label="Budgets" variant="ghost" small onPress={() => router.push("/budgets")} />
          <Button label="Goals" variant="ghost" small onPress={() => router.push("/goals")} />
          <Button label="Accounts" variant="ghost" small onPress={() => router.push("/accounts")} />
          <Button label="Income" variant="ghost" small onPress={() => router.push("/income")} />
          <Button label="Savings" variant="ghost" small onPress={() => router.push("/savings")} />
          <Button label="Review" variant="ghost" small onPress={() => router.push("/review")} />
          <Button label="Import" variant="ghost" small onPress={() => router.push("/import")} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.paper },
  page: { padding: 16, paddingBottom: 40 },
  topline: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  toplineText: { flex: 1 },
  title: { fontSize: 24, fontWeight: "700", color: theme.ink },
  sub: { marginTop: 4, fontSize: 13, color: theme.dim },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  banner: { fontSize: 13, color: theme.ink2 },
  block: { marginTop: 12 },
  muted: { marginTop: 10, fontSize: 13, color: theme.dim },
  mono: { marginTop: 8, fontSize: 12, color: theme.ink2 },
  errorActions: { marginTop: 16 },
  footerLinks: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
});
