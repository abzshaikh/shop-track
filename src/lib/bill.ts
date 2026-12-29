// Rolls a set of trips up into one itemised bill (what the dashboard prints).
// Category lines come from item totals; discounts, tax and charges are listed
// separately so the lines always add up to the same grand total shown elsewhere.
import type { ShoppingTrip } from "../types";
import { round2 } from "./calculations";

export interface NamedAmount {
  name: string;
  amount: number;
}

export interface Bill {
  lines: NamedAmount[];
  discount: number;
  tax: number;
  charges: number;
  total: number;
  trips: number;
  stores: number;
}

export function sumTrips(trips: Pick<ShoppingTrip, "grandTotal">[]): number {
  return round2(trips.reduce((s, t) => s + t.grandTotal, 0));
}

/** Adds up `amount` per `name`, largest first. */
export function groupAmounts(entries: NamedAmount[]): NamedAmount[] {
  const map = new Map<string, number>();
  for (const e of entries) map.set(e.name, (map.get(e.name) || 0) + e.amount);
  return Array.from(map, ([name, amount]) => ({ name, amount: round2(amount) })).sort((a, b) => b.amount - a.amount);
}

export function categoryTotals(trips: ShoppingTrip[]): NamedAmount[] {
  return groupAmounts(trips.flatMap((t) => t.items.map((it) => ({ name: it.category || "Other", amount: it.total }))));
}

export function buildBill(trips: ShoppingTrip[], maxLines = 6): Bill {
  const categories = categoryTotals(trips);
  const lines =
    categories.length > maxLines
      ? [
          ...categories.slice(0, maxLines - 1),
          { name: "Everything else", amount: round2(categories.slice(maxLines - 1).reduce((s, c) => s + c.amount, 0)) },
        ]
      : categories;
  return {
    lines,
    discount: round2(trips.reduce((s, t) => s + (t.discountAmount || 0), 0)),
    tax: round2(trips.reduce((s, t) => s + (t.taxAmount || 0), 0)),
    charges: round2(trips.reduce((s, t) => s + (t.otherCharges || 0), 0)),
    total: sumTrips(trips),
    trips: trips.length,
    stores: new Set(trips.map((t) => t.storeName.trim().toLowerCase()).filter(Boolean)).size,
  };
}
