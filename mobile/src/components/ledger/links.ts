/**
 * Deep links into the ledger tab, the native twin of the web's `ledgerHref`.
 * Every derived number on the dashboard opens the rows behind it through here.
 */
import { ledgerHref, type LedgerLink } from "@gullak/core/links";

/** `/ledger?category=…&from=…` — the route the ledger tab listens on. */
export function ledgerRoute(link: LedgerLink = {}): string {
  const href = ledgerHref(link);
  const [path, query] = href.split("?");
  // the web href is `/ledger/?…`; expo-router matches `/ledger` with no trailing slash
  const route = path.replace(/\/+$/, "") || "/ledger";
  return query ? `${route}?${query}` : route;
}
