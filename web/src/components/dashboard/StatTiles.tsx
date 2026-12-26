import Link from "next/link";
import Icon, { type IconName } from "@/components/ui/Icon";
import { money } from "@gullak/core/format";
import { flowLink, ledgerHref, spendLink } from "@gullak/core/links";
import type { Dashboard } from "@/lib/api";
import s from "./dashboard.module.scss";

export default function StatTiles({ data }: { data: Dashboard }) {
  const { period_start: from, period_end: to } = data;
  const tiles: { label: string; value: number; icon: IconName; tone: string; href: string }[] = [
    { label: "Income", value: data.income, icon: "income", tone: s.toneTeal, href: ledgerHref(flowLink("income", from, to)) },
    { label: "Spent", value: data.spent, icon: "wallet", tone: s.toneCoral, href: ledgerHref(spendLink(from, to)) },
    { label: "Saved & invested", value: data.invested, icon: "savings", tone: s.toneViolet, href: "/savings/" },
    { label: "Bills still due", value: data.committed, icon: "review", tone: s.toneAmber, href: "#due" },
  ];

  return (
    <div className={s.tiles}>
      {tiles.map((tile) => (
        <Link key={tile.label} href={tile.href} className={`${s.tile} ${tile.tone}`}>
          <span className={s.tileIcon}>
            <Icon name={tile.icon} />
          </span>
          <span className={s.tileText}>
            <small>{tile.label}</small>
            <b>{money(tile.value)}</b>
          </span>
        </Link>
      ))}
    </div>
  );
}
