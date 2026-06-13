// src/shared/lib/format.ts
//
// Shared formatting helpers. `date-fns` examples live here so date logic isn't
// duplicated across features. date-fns is tree-shakeable — import only what you
// use.

import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";

/** "2026-06-06T10:00:00Z" → "Jun 6, 2026". Safe on bad input. */
export function formatDate(iso: string, pattern = "PP"): string {
  const date = parseISO(iso);
  return isValid(date) ? format(date, pattern) : "—";
}

/** "2026-06-06T10:00:00Z" → "about 2 hours ago". */
export function formatRelative(iso: string): string {
  const date = parseISO(iso);
  return isValid(date) ? formatDistanceToNow(date, { addSuffix: true }) : "—";
}

/** 1234.5 → "$1,234.50". Uses the platform Intl API (no extra deps). */
export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
}
