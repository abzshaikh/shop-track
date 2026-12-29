import { CURRENCIES, type Currency } from "../types";

const LOCALE_BY_CURRENCY: Record<Currency, string> = {
  INR: "en-IN",
  USD: "en-US",
  EUR: "de-DE",
  GBP: "en-GB",
  AED: "ar-AE",
};

/** Format a plain numeric amount using the given currency's proper locale/symbol. Never store this string. */
export function formatCurrency(amount: number, currency: Currency = "INR"): string {
  const value = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(LOCALE_BY_CURRENCY[currency] || "en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)}`;
  }
}

export function formatNumber(value: number, digits = 0): string {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0);
}

/** Short form for chart axes, e.g. ₹12K, ₹1.5L. Indian units for rupees, K/M elsewhere. */
export function formatAxisAmount(amount: number, currency: Currency = "INR"): string {
  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? "";
  const trim = (v: number) => String(Math.round(v * 10) / 10);
  const steps: [number, string][] = currency === "INR" ? [[1e7, "Cr"], [1e5, "L"], [1e3, "K"]] : [[1e6, "M"], [1e3, "K"]];
  for (const [size, unit] of steps) if (amount >= size && amount >= 1e3) return `${symbol}${trim(amount / size)}${unit}`;
  return `${symbol}${trim(amount)}`;
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}
