"use client";

import Link from "next/link";
import s from "./ModeSwitch.module.scss";

export type Mode = "agent" | "manual";
export const MODE_STORAGE = "gullak.mode";

/** The assistant is the default view; choosing the dashboard is remembered. */
export default function ModeSwitch({ mode, dark }: { mode: Mode; dark?: boolean }) {
  const option = (value: Mode, href: string, label: string) => (
    <Link
      href={href}
      aria-current={mode === value ? "true" : undefined}
      className={mode === value ? s.on : undefined}
      onClick={() => localStorage.setItem(MODE_STORAGE, value)}
    >
      {label}
    </Link>
  );

  return (
    <nav className={`${s.switch} ${dark ? s.dark : ""}`} aria-label="View">
      {option("agent", "/agent/", "✦ Assistant")}
      {option("manual", "/", "Dashboard")}
    </nav>
  );
}
