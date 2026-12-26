import { StyleSheet, Text, View } from "react-native";

import { theme } from "@/theme";

type Props = {
  page: number; // zero-based
  pageCount: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
};

/** Page numbers with ellipsis, so 40 pages never becomes 40 buttons. */
function pageWindow(page: number, pageCount: number): (number | "…")[] {
  const current = page + 1;
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);

  const pages = new Set<number>([1, pageCount, current, current - 1, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= pageCount - 2) [pageCount - 3, pageCount - 2, pageCount - 1].forEach((p) => pages.add(p));

  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

export default function Pagination({ page, pageCount, pageSize, total, onPage }: Props) {
  if (total === 0) return null;

  const from = page * pageSize + 1;
  const to = Math.min((page + 1) * pageSize, total);

  return (
    <View style={styles.wrap}>
      <Text style={styles.info}>
        {from}–{to} of {total}
      </Text>

      <View style={styles.pages}>
        <Text
          onPress={() => onPage(page - 1)}
          style={[styles.pageBtn, page === 0 && styles.pageOff]}
          suppressHighlighting
        >
          Prev
        </Text>

        {pageWindow(page, pageCount).map((p, i) =>
          p === "…" ? (
            <Text key={`gap-${i}`} style={styles.gap}>
              …
            </Text>
          ) : (
            <Text
              key={p}
              onPress={() => onPage(p - 1)}
              style={[styles.pageBtn, p === page + 1 && styles.pageOn]}
              suppressHighlighting
            >
              {p}
            </Text>
          ),
        )}

        <Text
          onPress={() => onPage(page + 1)}
          style={[styles.pageBtn, page >= pageCount - 1 && styles.pageOff]}
          suppressHighlighting
        >
          Next
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 14, gap: 8 },
  info: { fontSize: 12, color: theme.dim, fontVariant: ["tabular-nums"] },
  pages: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  pageBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: theme.radiusSm, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.card, color: theme.ink2, fontSize: 12, fontWeight: "600", overflow: "hidden", },
  pageOn: { borderColor: theme.green, backgroundColor: theme.greenSoft, color: theme.greenInk },
  pageOff: { opacity: 0.4 },
  gap: { paddingHorizontal: 4, fontSize: 12, color: theme.dim },
});
