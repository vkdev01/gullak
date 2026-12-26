import type { IconName } from "@/components/ui/Icon";

export const site = {
  name: "Gullak",
  tagline: "A ledger detailed enough for an accountant.",
  description: "MVP 0 — accounts, categories and a ledger you can trust, before any agent touches it.",
  repoUrl: "https://github.com/vkdev01/gullak",
};

export type NavItem = { href: string; label: string; icon: IconName };

export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Money",
    items: [
      { href: "/", label: "Dashboard", icon: "dashboard" },
      { href: "/ledger/", label: "Ledger", icon: "ledger" },
      { href: "/review/", label: "Review", icon: "review" },
      { href: "/import/", label: "Import", icon: "import" },
    ],
  },
  {
    label: "Plan",
    items: [
      { href: "/budgets/", label: "Budgets", icon: "budget" },
      { href: "/goals/", label: "Goals", icon: "goal" },
    ],
  },
  {
    label: "Wealth",
    items: [
      { href: "/income/", label: "Income", icon: "income" },
      { href: "/savings/", label: "Savings & investments", icon: "savings" },
      { href: "/accounts/", label: "Accounts", icon: "accounts" },
    ],
  },
];
