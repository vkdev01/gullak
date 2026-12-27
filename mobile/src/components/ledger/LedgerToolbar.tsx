import { StyleSheet, Text, TextInput, View } from "react-native";

import type { Account, Category } from "@gullak/core/api";
import type { LedgerFilters, LedgerView } from "@gullak/core/hooks/useLedger";

import { Choice } from "@/components/money/ui";
import { theme } from "@/theme";

type Props = {
  accounts: Account[];
  categories: Category[];
  filters: LedgerFilters;
  reviewCount: number;
  onFiltersChange: (next: LedgerFilters) => void;
};

const VIEWS: { key: LedgerView; label: string }[] = [
  { key: "all", label: "All" },
  { key: "review", label: "Needs review" },
  { key: "uncategorised", label: "Uncategorised" },
];

const FLOW_LABEL: Record<string, string> = {
  spend: "Spending only",
  income: "Income only",
  invest: "Saved & invested",
  withdraw: "Withdrawals",
};

/** Search, account and category filters, and the view switch — the web toolbar without hotkeys. */
export default function LedgerToolbar({ accounts, categories, filters, reviewCount, onFiltersChange }: Props) {
  const leaves = categories.filter((c) => c.parent_id);
  const parents = categories.filter((c) => !c.parent_id);

  const accountOptions = [
    { value: "", label: "All accounts" },
    ...accounts.map((a) => ({ value: a.id, label: a.name })),
  ];
  const categoryOptions = [
    { value: "", label: "All categories" },
    ...parents.map((p) => ({ value: p.id, label: p.name, hint: "whole group" })),
    ...leaves.map((c) => ({
      value: c.id,
      label: c.name,
      hint: parents.find((p) => p.id === c.parent_id)?.name,
    })),
  ];

  return (
    <View style={styles.toolbar}>
      <TextInput
        value={filters.query}
        onChangeText={(query) => onFiltersChange({ ...filters, query })}
        placeholder="Search merchant or note"
        placeholderTextColor={theme.dim}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.search}
      />

      <View style={styles.selects}>
        <View style={styles.select}>
          <Choice
            value={filters.accountId}
            title="Filter by account"
            placeholder="All accounts"
            options={accountOptions}
            onChange={(accountId) => onFiltersChange({ ...filters, accountId })}
          />
        </View>
        <View style={styles.select}>
          <Choice
            value={filters.categoryId}
            title="Filter by category"
            placeholder="All categories"
            options={categoryOptions}
            onChange={(categoryId) => onFiltersChange({ ...filters, categoryId })}
          />
        </View>
      </View>

      <View style={styles.chips}>
        {filters.direction ? (
          <Chip
            label={filters.direction === "debit" ? "Money out only" : "Money in only"}
            onPress={() => onFiltersChange({ ...filters, direction: "" })}
          />
        ) : null}
        {filters.flow ? (
          <Chip
            label={FLOW_LABEL[filters.flow] ?? filters.flow}
            onPress={() => onFiltersChange({ ...filters, flow: "" })}
          />
        ) : null}
        {filters.tag ? (
          <Chip label={`#${filters.tag}`} onPress={() => onFiltersChange({ ...filters, tag: "" })} />
        ) : null}
        {filters.excludeTransfers ? (
          <Chip
            label="Transfers hidden"
            onPress={() => onFiltersChange({ ...filters, excludeTransfers: false })}
          />
        ) : null}
      </View>

      <View style={styles.segment}>
        {VIEWS.map((view) => {
          const on = filters.view === view.key;
          const count = view.key === "review" && reviewCount > 0 ? ` · ${reviewCount}` : "";
          return (
            <Text
              key={view.key}
              onPress={() => onFiltersChange({ ...filters, view: view.key })}
              style={[styles.segItem, on && styles.segOn]}
            >
              {view.label}
              {count}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Text onPress={onPress} style={styles.chip}>
      {label} ×
    </Text>
  );
}

const styles = StyleSheet.create({
  toolbar: { marginTop: 12, gap: 8 },
  search: { borderWidth: 1, borderColor: theme.line, borderRadius: theme.radiusSm, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: theme.ink, backgroundColor: theme.card, },
  selects: { flexDirection: "row", gap: 8 },
  select: { flex: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: theme.radiusSm, backgroundColor: theme.greenSoft, color: theme.greenInk, fontSize: 12, fontWeight: "600", overflow: "hidden", },
  segment: { flexDirection: "row", padding: 3, borderRadius: theme.radiusSm, backgroundColor: theme.sunken, },
  segItem: { flex: 1, paddingVertical: 7, textAlign: "center", borderRadius: theme.radiusSm, fontSize: 12, fontWeight: "600", color: theme.dim, overflow: "hidden", },
  segOn: { backgroundColor: theme.card, color: theme.ink },
});
