const PATHS = {
  dashboard: "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z",
  ledger: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  review: "M12 3a9 9 0 100 18 9 9 0 000-18zM8.5 12l2.5 2.5 4.5-5",
  import: "M12 3v12M7 10.5l5 5 5-5M4 20h16",
  budget: "M11 4a8.5 8.5 0 109 9h-9zM15 3.5A7 7 0 0120.500 9H15z",
  goal: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8zM12 12h.01",
  income: "M3 17l6-6 4 4 8-8M15 7h6v6",
  savings: "M12 3l8 3.5v5.5c0 4.500-3.2 7.700-8 9-4.800-1.3-8-4.500-8-9V6.500zM9 12l2 2 4-4",
  accounts: "M3 9.500L12 4l9 5.500zM6 10v7M10 10v7M14 10v7M18 10v7M3 20h18",
  sparkle: "M11 3l1.9 5.600L18.500 10.500l-5.600 1.9L11 18l-1.9-5.600L3.500 10.500l5.600-1.9zM18.500 15.500l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z",
  mic: "M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM5.500 11a6.500 6.500 0 0013 0M12 17.500V21",
  stop: "M7 7h10v10H7z",
  send: "M12 19V5M6 11l6-6 6 6",
  clip: "M20 11.500l-8 8a5 5 0 01-7-7l8.500-8.500a3.300 3.300 0 014.700 4.700l-8.500 8.500a1.700 1.700 0 01-2.400-2.400l7.800-7.800",
  volume: "M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9a4 4 0 010 6M19 6.500a7.500 7.500 0 010 11",
  wallet: "M4 7.500A2.500 2.500 0 016.500 5H18v3M4 7.500V17a2 2 0 002 2h14V8H6.500A2.500 2.500 0 014 7.500zM16 13.500h.01",
  plus: "M12 5v14M5 12h14",
  chart: "M5 20v-9M12 20V4M19 20v-6",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4.200-4.200",
  signout: "M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4M10 16l-4-4 4-4M6 12h10",
  play: "M7 4.500v15l12-7.500z",
  settings:
    "M4 7h9M17 7h3M15 5a2 2 0 100 4 2 2 0 000-4zM4 17h3M11 17h9M9 15a2 2 0 100 4 2 2 0 000-4z",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: "none" }}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
