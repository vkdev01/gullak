import { Fragment, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { theme } from "@/theme";

const ITEM = /^\s*(\d+[.)]|[-•*])\s+/;

type Block = { list: boolean; ordered: boolean; lines: string[] };

/** Only **bold** and lists, built as Text nodes so model output is never parsed as markup. */
const bold = (text: string): ReactNode =>
  text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? (
      <Text key={i} style={styles.strong}>
        {part}
      </Text>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );

export default function RichText({ text }: { text: string }) {
  const blocks: Block[] = [];
  for (const raw of text.replace(/^#+\s*/gm, "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const match = line.match(ITEM);
    const list = Boolean(match);
    const ordered = Boolean(match && /\d/.test(match[1] ?? ""));
    const last = blocks[blocks.length - 1];
    if (last && list && last.list && last.ordered === ordered) last.lines.push(line.replace(ITEM, ""));
    else blocks.push({ list, ordered, lines: [line.replace(ITEM, "")] });
  }

  // keeps numbering going when a note sits between two items
  let next = 1;

  return (
    <View style={styles.text}>
      {blocks.map((block, i) => {
        if (!block.list) {
          return (
            <Text key={i} style={styles.paragraph}>
              {bold(block.lines[0] ?? "")}
            </Text>
          );
        }
        const start = next;
        if (block.ordered) next += block.lines.length;
        return (
          <View key={i} style={styles.list}>
            {block.lines.map((line, j) => (
              <View key={j} style={styles.item}>
                <Text style={styles.marker}>{block.ordered ? `${start + j}.` : "•"}</Text>
                <Text style={styles.itemText}>{bold(line)}</Text>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  text: {
    alignSelf: "stretch",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: theme.radius,
    borderTopLeftRadius: 4,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.line,
  },
  paragraph: { fontSize: 15, lineHeight: 23, color: theme.ink },
  strong: { fontWeight: "700" },
  list: { marginTop: 4 },
  item: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  marker: { fontSize: 15, lineHeight: 23, color: theme.dim, minWidth: 16 },
  itemText: { flex: 1, fontSize: 15, lineHeight: 23, color: theme.ink },
});
