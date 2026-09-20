// Centralized calculation utilities.
// EVERY place in the app that needs a shopping total (cart form, history list,
// dashboard aggregation, reports) must import from here so the numbers are
// always derived identically. Never re-implement this math elsewhere.
//
// Monetary math is done in integer "paisa/cents" (value * 100, rounded) to
// avoid floating point drift, then converted back to a rounded 2-decimal
// number for storage/display.

import type { DiscountType, ShoppingItem } from "../types";

// A tiny epsilon nudges values that land a hair below a whole cent (e.g.
// 1.5 * 99.99 === 149.98499999999999 in IEEE754 float math) back up to the
// mathematically correct cent before rounding, without affecting any
// legitimately different value at real-world money precision.
const EPSILON = 1e-7;
const toMinor = (value: number) => Math.round((Number(value) || 0) * 100 + EPSILON);
const toMajor = (minor: number) => Math.round(minor) / 100;

/** quantity * unitPrice, rounded to 2 decimals, never negative. */
export function calcItemTotal(quantity: number, unitPrice: number): number {
  const q = Math.max(0, Number(quantity) || 0);
  const p = Math.max(0, Number(unitPrice) || 0);
  return toMajor(Math.round(q * p * 100 + EPSILON));
}

/** Sum of all item totals. */
export function calcSubtotal(items: Pick<ShoppingItem, "total">[]): number {
  const minor = items.reduce((sum, it) => sum + toMinor(it.total), 0);
  return toMajor(minor);
}

/** Discount amount from either a fixed value or a percentage of subtotal, capped at subtotal. */
export function calcDiscountAmount(
  subtotal: number,
  discountType: DiscountType,
  discountValue: number
): number {
  const value = Math.max(0, Number(discountValue) || 0);
  let amountMinor: number;
  if (discountType === "percentage") {
    const pct = Math.min(100, value);
    amountMinor = Math.round((toMinor(subtotal) * pct) / 100);
  } else {
    amountMinor = toMinor(value);
  }
  amountMinor = Math.min(amountMinor, toMinor(subtotal));
  return toMajor(amountMinor);
}

/** Tax is applied to (subtotal - discount). */
export function calcTaxAmount(
  subtotal: number,
  discountAmount: number,
  taxPercentage: number
): number {
  const pct = Math.max(0, Number(taxPercentage) || 0);
  const taxable = Math.max(0, toMinor(subtotal) - toMinor(discountAmount));
  const amountMinor = Math.round((taxable * pct) / 100);
  return toMajor(amountMinor);
}

/** grandTotal = subtotal - discount + tax + otherCharges (never below 0). */
export function calcGrandTotal(
  subtotal: number,
  discountAmount: number,
  taxAmount: number,
  otherCharges: number
): number {
  const minor =
    toMinor(subtotal) - toMinor(discountAmount) + toMinor(taxAmount) + toMinor(Math.max(0, otherCharges || 0));
  return toMajor(Math.max(0, minor));
}

export interface TripTotals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
}

/** Convenience: compute the full totals block for a set of items + charges. */
export function computeTripTotals(
  items: Pick<ShoppingItem, "total">[],
  discountType: DiscountType,
  discountValue: number,
  taxPercentage: number,
  otherCharges: number
): TripTotals {
  const subtotal = calcSubtotal(items);
  const discountAmount = calcDiscountAmount(subtotal, discountType, discountValue);
  const taxAmount = calcTaxAmount(subtotal, discountAmount, taxPercentage);
  const grandTotal = calcGrandTotal(subtotal, discountAmount, taxAmount, otherCharges);
  return { subtotal, discountAmount, taxAmount, grandTotal };
}

export function round2(value: number): number {
  return toMajor(toMinor(value));
}
