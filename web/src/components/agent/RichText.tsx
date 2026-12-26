import { Fragment, type ReactNode } from "react";
import s from "./agent.module.scss";

const ITEM = /^\s*(\d+[.)]|[-•*])\s+/;

/** Only **bold** and lists, built as elements so model output is never parsed as HTML. */
const bold = (text: string): ReactNode =>
  text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>));

export const plainText = (text: string) => text.replace(/\*\*/g, "").replace(/^#+\s*/gm, "");

export default function RichText({ text }: { text: string }) {
  const blocks: { list: boolean; ordered: boolean; lines: string[] }[] = [];
  for (const raw of text.replace(/^#+\s*/gm, "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const match = line.match(ITEM);
    const list = Boolean(match);
    const ordered = Boolean(match && /\d/.test(match[1]));
    const last = blocks[blocks.length - 1];
    if (last && list && last.list && last.ordered === ordered) last.lines.push(line.replace(ITEM, ""));
    else blocks.push({ list, ordered, lines: [line.replace(ITEM, "")] });
  }

  // keeps numbering going when a note sits between two items
  let next = 1;

  return (
    <div className={s.text}>
      {blocks.map((block, i) => {
        if (!block.list) return <p key={i}>{bold(block.lines[0])}</p>;
        const items = block.lines.map((line, j) => <li key={j}>{bold(line)}</li>);
        if (!block.ordered) return <ul key={i}>{items}</ul>;
        const start = next;
        next += items.length;
        return (
          <ol key={i} start={start}>
            {items}
          </ol>
        );
      })}
    </div>
  );
}
