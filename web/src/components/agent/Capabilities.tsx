import Icon, { type IconName } from "@/components/ui/Icon";
import s from "./capabilities.module.scss";

const GROUPS: { title: string; icon: IconName; asks: [string, string][] }[] = [
  {
    title: "Understand",
    icon: "chart",
    asks: [
      ["How am I doing?", "How am I doing this month?"],
      ["Where money went", "Where did my money go this month?"],
      ["Month by month", "Show my income and savings month by month"],
      ["Review my money", "Review my money: what is wrong and what should I do?"],
    ],
  },
  {
    title: "Record",
    icon: "plus",
    asks: [
      ["Add a spend", "Spent 250 on coffee"],
      ["Find entries", "Show my last 5 Swiggy entries"],
      ["Needs review", "What needs review?"],
      ["Move money", "Move 5000 from HDFC Savings to Cash"],
    ],
  },
  {
    title: "Plan",
    icon: "goal",
    asks: [
      ["Can I afford it?", "Can I afford a 30000 rupee phone?"],
      ["Set a budget", "Set a food budget of 15000"],
      ["Start a goal", "Start a Goa trip goal of 50000"],
      ["Start investing", "Start a PPF with 5000 a month"],
    ],
  },
  {
    title: "Set up",
    icon: "settings",
    asks: [
      ["Add an account", "Add an SBI bank account with 20000"],
      ["Filing rule", "Always file Chaayos under Coffee"],
      ["Salary day", "My salary comes on the 5th"],
      ["Open the ledger", "Open the ledger"],
    ],
  },
];

/** Everything the assistant can do, one tap each. */
export default function Capabilities({ onAsk, disabled }: { onAsk: (text: string) => void; disabled: boolean }) {
  return (
    <nav className={s.rail} aria-label="What Gullak can do">
      {GROUPS.map((group) => (
        <section key={group.title}>
          <h2>
            <Icon name={group.icon} size={14} />
            {group.title}
          </h2>
          {group.asks.map(([label, text]) => (
            <button key={label} type="button" title={text} disabled={disabled} onClick={() => onAsk(text)}>
              {label}
            </button>
          ))}
        </section>
      ))}
      <p>
        <Icon name="clip" size={13} /> Attach a CSV, or paste bank SMS messages into the box.
      </p>
    </nav>
  );
}
