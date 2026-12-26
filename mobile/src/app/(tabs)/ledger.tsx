import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { api } from "@gullak/core/api";
import { money, monthLabelFromKey, shortDate } from "@gullak/core/format";
import { useAccounts } from "@gullak/core/hooks/useAccounts";
import { useCategories } from "@gullak/core/hooks/useCategories";
import { hasActiveFilters, useLedger } from "@gullak/core/hooks/useLedger";
import { parseLedgerLink } from "@gullak/core/links";

import LedgerList from "@/components/ledger/LedgerList";
import LedgerToolbar from "@/components/ledger/LedgerToolbar";
import Pagination from "@/components/ledger/Pagination";
import PeriodNav from "@/components/ledger/PeriodNav";
import QuickAddBar from "@/components/ledger/QuickAddBar";
import TransactionSheet from "@/components/ledger/TransactionSheet";
import { Button, Choice } from "@/components/money/ui";
import { theme } from "@/theme";

export default function LedgerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // the dashboard links here with ?category=…&from=…, so the window follows the link
  const linkKey = useMemo(() => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === "string") qs.set(key, value);
      else if (Array.isArray(value) && typeof value[0] === "string") qs.set(key, value[0]);
    }
    return qs.toString();
  }, [params]);
  const link = useMemo(() => parseLedgerLink(new URLSearchParams(linkKey)), [linkKey]);

  const { accounts } = useAccounts();
  const { categories } = useCategories();
  const ledger = useLedger(link, linkKey);

  const [openId, setOpenId] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [bulkCategory, setBulkCategory] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const reviewCount = useMemo(() => ledger.transactions.filter((t) => t.needs_review).length, [ledger.transactions]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await ledger.reload();
    } finally {
      setRefreshing(false);
    }
  }, [ledger]);

  function endSelecting() {
    setSelecting(false);
    setSelected(new Set());
    setConfirmBulk(false);
    setBulkCategory("");
  }

  function toggleSelect(id: string) {
    setSelecting(true);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function deleteSelected() {
    setBulkBusy(true);
    try {
      const deleted = await ledger.remove([...selected]);
      setNotice(`Deleted ${deleted} ${deleted === 1 ? "entry" : "entries"}`);
      endSelecting();
    } catch (e) {
      setNotice((e as Error).message);
      setConfirmBulk(false);
    } finally {
      setBulkBusy(false);
    }
  }

  async function categoriseSelected() {
    setBulkBusy(true);
    try {
      const { updated } = await api.bulkCategorise([...selected], bulkCategory);
      await ledger.reload();
      setNotice(`Filed ${updated} ${updated === 1 ? "entry" : "entries"}`);
      endSelecting();
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleAdd(input: {
    accountId: string;
    amount: number;
    direction?: "debit" | "credit";
    merchant: string;
    date: string;
    note?: string;
    tags?: string[];
  }) {
    const row = await ledger.add(input);
    ledger.reveal(row.occurred_at);
    const filed = row.category_name ? `→ ${row.category_name}` : "· uncategorised";
    const hidden =
      hasActiveFilters(ledger.filters) ||
      Boolean(ledger.filters.accountId && ledger.filters.accountId !== row.account_id);
    setNotice(
      `Added ${row.direction === "credit" ? "+" : "−"}${money(row.amount)} · ${row.merchant} ${filed}${
        hidden ? " · hidden by the filters" : ""
      }`,
    );
  }

  if (ledger.error) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.page}>
          <Text style={styles.title}>Ledger</Text>
          <Text style={styles.muted}>Could not load the ledger: {ledger.error}</Text>
          <View style={styles.errorActions}>
            <Button label="Try again" small onPress={() => void ledger.reload()} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const periodLabel = ledger.range
    ? ledger.range.start === ledger.range.end
      ? shortDate(ledger.range.start)
      : `${shortDate(ledger.range.start)} – ${shortDate(ledger.range.end)}`
    : ledger.allTime
      ? "All time"
      : monthLabelFromKey(ledger.month);

  const categoryOptions = [
    { value: "", label: "Pick a category…" },
    ...categories
      .filter((c) => c.parent_id)
      .map((c) => ({
        value: c.id,
        label: c.name,
        hint: categories.find((p) => p.id === c.parent_id)?.name,
      })),
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={theme.green} />}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Ledger</Text>
          <Text style={styles.sub}>
            {periodLabel} · {ledger.totals.count} {ledger.totals.count === 1 ? "entry" : "entries"}
          </Text>
          <View style={styles.actions}>
            <Button
              label={selecting ? "Done selecting" : "Select"}
              variant="ghost"
              small
              onPress={() => (selecting ? endSelecting() : setSelecting(true))}
            />
            <Button label="Import a statement" variant="ghost" small onPress={() => router.push("/import")} />
          </View>
        </View>

        <View style={styles.period}>
          <View style={styles.periodMain}>
            <Text style={styles.periodLabel}>Spent · {periodLabel}</Text>
            <Text style={styles.periodValue}>{money(ledger.totals.out)}</Text>
          </View>
          <View style={styles.periodSide}>
            <View style={styles.periodCell}>
              <Text style={styles.periodLabel}>In</Text>
              <Text style={styles.periodSmall}>{money(ledger.totals.income)}</Text>
            </View>
            <View style={styles.periodCell}>
              <Text style={styles.periodLabel}>Net</Text>
              <Text style={[styles.periodSmall, ledger.totals.net < 0 && styles.neg]}>{money(ledger.totals.net)}</Text>
            </View>
            <View style={styles.periodCell}>
              <Text style={styles.periodLabel}>Entries</Text>
              <Text style={styles.periodSmall}>{ledger.totals.count}</Text>
            </View>
          </View>
        </View>

        <QuickAddBar
          accounts={accounts}
          preferredAccountId={ledger.filters.accountId}
          onAdd={({ accountId, amount, direction, merchant, date, note, tags }) =>
            handleAdd({ accountId, amount, direction, merchant, date, note, tags })
          }
        />

        {notice ? (
          <Pressable style={styles.notice} onPress={() => setNotice(null)}>
            <Text style={styles.noticeText}>{notice}</Text>
            <Text style={styles.noticeClose}>×</Text>
          </Pressable>
        ) : null}

        <LedgerToolbar
          accounts={accounts}
          categories={categories}
          filters={ledger.filters}
          reviewCount={reviewCount}
          onFiltersChange={ledger.setFilters}
        />

        <PeriodNav
          month={ledger.month}
          allTime={ledger.allTime}
          range={ledger.range}
          isCurrentMonth={ledger.isCurrentMonth}
          onStep={ledger.stepMonth}
          onThisMonth={ledger.goToThisMonth}
          onToggleAllTime={ledger.showAllTime}
          onClearRange={ledger.clearRange}
        />

        {selecting ? (
          <View style={styles.bulk}>
            <Text style={styles.bulkTitle}>{selected.size} selected</Text>
            <Pressable onPress={() => setSelected(new Set(ledger.transactions.map((t) => t.id)))}>
              <Text style={styles.bulkLink}>
                Select all {ledger.transactions.length} on this page
              </Text>
            </Pressable>

            {confirmBulk ? (
              <>
                <Text style={styles.bulkText}>
                  Delete {selected.size} {selected.size === 1 ? "entry" : "entries"}? Balances change back; this cannot
                  be undone.
                </Text>
                <View style={styles.bulkRow}>
                  <Button
                    label={bulkBusy ? "Deleting…" : "Yes, delete"}
                    small
                    disabled={bulkBusy || selected.size === 0}
                    onPress={() => void deleteSelected()}
                  />
                  <Button label="Keep them" small variant="ghost" onPress={() => setConfirmBulk(false)} />
                </View>
              </>
            ) : (
              <>
                <View style={styles.bulkPick}>
                  <Choice
                    value={bulkCategory}
                    title="Category for the selected entries"
                    placeholder="File under…"
                    options={categoryOptions}
                    onChange={setBulkCategory}
                  />
                </View>
                <View style={styles.bulkRow}>
                  <Button
                    label="Apply"
                    small
                    disabled={!bulkCategory || selected.size === 0 || bulkBusy}
                    onPress={() => void categoriseSelected()}
                  />
                  <Button
                    label="Delete…"
                    small
                    variant="ghost"
                    disabled={selected.size === 0}
                    onPress={() => setConfirmBulk(true)}
                  />
                </View>
              </>
            )}
          </View>
        ) : null}

        <LedgerList
          days={ledger.days}
          categories={categories}
          view={ledger.filters.view}
          hasAny={ledger.transactions.length > 0}
          loading={ledger.loading}
          total={ledger.totals.count}
          out={ledger.totals.out}
          income={ledger.totals.income}
          selecting={selecting}
          selected={selected}
          onRecategorise={ledger.recategorise}
          onOpen={setOpenId}
          onSelect={toggleSelect}
        />

        <Pagination
          page={ledger.page}
          pageCount={ledger.pageCount}
          pageSize={ledger.pageSize}
          total={ledger.totals.count}
          onPage={ledger.setPage}
        />
      </ScrollView>

      <TransactionSheet
        id={openId}
        categories={categories}
        onClose={() => setOpenId(null)}
        onRecategorise={ledger.recategorise}
        onChanged={() => void ledger.reload()}
        onDeleted={(deleted) => {
          void ledger.reload();
          setNotice(`Deleted ${deleted} ${deleted === 1 ? "entry" : "entries"}`);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.paper },
  page: { padding: 16, paddingBottom: 40 },
  header: { gap: 2 },
  title: { fontSize: 24, fontWeight: "700", color: theme.ink },
  sub: { marginTop: 4, fontSize: 13, color: theme.dim },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  muted: { marginTop: 10, fontSize: 13, color: theme.dim },
  errorActions: { marginTop: 14 },

  period: {
    marginTop: 12,
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  periodMain: {},
  periodLabel: { fontSize: 11, fontWeight: "600", color: theme.dim },
  periodValue: { marginTop: 2, fontSize: 26, fontWeight: "700", color: theme.ink, fontVariant: ["tabular-nums"] },
  periodSide: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  periodCell: { flex: 1 },
  periodSmall: { marginTop: 2, fontSize: 14, fontWeight: "600", color: theme.ink2, fontVariant: ["tabular-nums"] },
  neg: { color: theme.danger },

  notice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    padding: 10,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.greenSoft,
  },
  noticeText: { flex: 1, fontSize: 12, color: theme.greenInk },
  noticeClose: { marginLeft: 8, fontSize: 16, color: theme.greenInk },

  bulk: {
    marginTop: 12,
    padding: 12,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.green,
    backgroundColor: theme.card,
    gap: 8,
  },
  bulkTitle: { fontSize: 14, fontWeight: "700", color: theme.ink },
  bulkLink: { fontSize: 13, fontWeight: "600", color: theme.green },
  bulkText: { fontSize: 13, color: theme.ink2 },
  bulkRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bulkPick: { marginTop: 2 },
});
