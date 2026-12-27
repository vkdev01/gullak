"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";
import type { Dashboard, GroupRow } from "@/lib/api";
import { money, shortDate } from "@gullak/core/format";
import s from "./glance.module.scss";

/** The ledger at a glance, beside the chat. Refreshes after every turn. */
export default function GlancePanel({ data, categories }: { data: Dashboard; categories: GroupRow[] }) {
  const top = [...categories].sort((a, b) => b.total - a.total).slice(0, 5);

  return (
    <aside className={s.panel} aria-label="Your money at a glance">
      <section className={s.balance}>
        <span className={s.label}>Free to spend</span>
        <b>{money(data.free_to_spend)}</b>
        <span className={s.sub}>
          {data.period_label} · {data.days_left} days left
        </span>
        <div className={s.pair}>
          <div>
            <span>Income</span>
            <strong>{money(data.income)}</strong>
          </div>
          <div>
            <span>Spent</span>
            <strong>{money(data.spent)}</strong>
          </div>
        </div>
      </section>

      {top.length > 0 && (
        <section className={s.card}>
          <h2>
            <Icon name="chart" size={15} /> Top spending
          </h2>
          <ul className={s.bars}>
            {top.map((row) => (
              <li key={row.key}>
                <span>{row.label}</span>
                <b>{money(row.total)}</b>
                <i style={{ width: `${Math.max((row.total / top[0].total) * 100, 4)}%` }} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.goals.length > 0 && (
        <section className={s.card}>
          <h2>
            <Icon name="goal" size={15} /> Goals
          </h2>
          <ul className={s.bars}>
            {data.goals.slice(0, 3).map((goal) => (
              <li key={goal.id}>
                <span>{goal.name}</span>
                <b>{Math.round(goal.progress_pct)}%</b>
                <i style={{ width: `${Math.min(Math.max(goal.progress_pct, 2), 100)}%` }} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.due_soon.length > 0 && (
        <section className={s.card}>
          <h2>
            <Icon name="wallet" size={15} /> Coming up
          </h2>
          <ul className={s.due}>
            {data.due_soon.slice(0, 3).map((bill) => (
              <li key={`${bill.merchant}-${bill.due}`}>
                <span>
                  {bill.merchant}
                  <small>{shortDate(bill.due)}</small>
                </span>
                <b>{money(bill.amount)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link href="/" className={s.more} onClick={() => localStorage.setItem("gullak.mode", "manual")}>
        Open the full dashboard →
      </Link>
    </aside>
  );
}
