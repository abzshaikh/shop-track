// Best-effort heuristic parser that turns raw OCR text from a receipt photo
// into a guess at store name, date, and line items. This is intentionally
// "dumb" pattern matching (no AI/LLM involved — the on-device OCR engine
// only recognizes characters, it has no idea what a "price" or "item" is)
// so results should always be treated as a draft: the UI that calls this
// must let the user review, edit, and remove lines before saving anything.

export interface ParsedReceiptItem {
  itemName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  sourceLine: string;
}

export interface ParsedReceipt {
  storeName?: string;
  date?: string; // ISO yyyy-MM-dd if confidently detected
  items: ParsedReceiptItem[];
  grandTotal?: number;
}

// Lines that are almost never an actual purchased item — summary/footer rows.
const NON_ITEM_KEYWORDS =
  /\b(sub ?total|total|tax|vat|gst|cgst|sgst|cash|change|card|balance|due|amount|paid|discount|round(ing)?|thank you|receipt|invoice|bill no|cashier|tel|phone|www\.|http)\b/i;

// A trailing price at the end of a line, e.g. "Milk 2 x 60.00     120.00" or "Bread   40".
const PRICE_AT_END = /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})|\d+)\s*$/;
// "2 x 60" / "2x60.00" style quantity-times-price.
const QTY_TIMES_PRICE = /(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:[.,]\d{1,2})?)/;
// A leading quantity like "2 Milk" or "2x Milk".
const LEADING_QTY = /^(\d+(?:\.\d+)?)\s*(?:x|X|×)?\s+/;

const DATE_PATTERNS: [RegExp, (m: RegExpMatchArray) => string | null][] = [
  // 24/08/2026, 24-08-2026, 24.08.2026 (day-first, common outside the US)
  [
    /\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})\b/,
    (m) => toIso(Number(m[3]), Number(m[2]), Number(m[1])),
  ],
  // 2026-08-24
  [
    /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/,
    (m) => toIso(Number(m[1]), Number(m[2]), Number(m[3])),
  ],
];

function toIso(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function toNumber(raw: string): number {
  // Normalize "1,234.56" and "1.234,56" style thousands/decimal separators
  // down to a plain float. Assume the last separator before <=2 trailing
  // digits is the decimal point.
  const cleaned = raw.replace(/\s/g, "");
  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");
  const decimalIdx = Math.max(lastComma, lastDot);
  if (decimalIdx === -1) return Number(cleaned) || 0;
  const intPart = cleaned.slice(0, decimalIdx).replace(/[.,]/g, "");
  const fracPart = cleaned.slice(decimalIdx + 1).replace(/[.,]/g, "");
  return Number(`${intPart}.${fracPart}`) || 0;
}

export function parseReceiptText(rawText: string): ParsedReceipt {
  const lines = rawText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const items: ParsedReceiptItem[] = [];
  let grandTotal: number | undefined;
  let date: string | undefined;

  for (const [pattern, toDate] of DATE_PATTERNS) {
    const match = rawText.match(pattern);
    if (match) {
      const iso = toDate(match);
      if (iso) {
        date = iso;
        break;
      }
    }
  }

  // Heuristic store name: first line with real letters that isn't obviously
  // a date/phone/address line, within the first few lines (receipts usually
  // put the store name at the very top).
  let storeName: string | undefined;
  for (const line of lines.slice(0, 5)) {
    const letters = line.replace(/[^a-zA-Z]/g, "");
    if (letters.length >= 3 && !/\d{3,}/.test(line)) {
      storeName = line;
      break;
    }
  }

  for (const line of lines) {
    if (NON_ITEM_KEYWORDS.test(line)) {
      // Still worth capturing the total if this is clearly the total line.
      if (/\btotal\b/i.test(line) && !/sub ?total/i.test(line)) {
        const m = line.match(PRICE_AT_END);
        if (m) grandTotal = toNumber(m[1]);
      }
      continue;
    }

    const qtyTimesPrice = line.match(QTY_TIMES_PRICE);
    const trailingPrice = line.match(PRICE_AT_END);
    if (!trailingPrice) continue;

    const lineTotal = toNumber(trailingPrice[1]);
    if (!(lineTotal > 0)) continue;

    let quantity = 1;
    let unitPrice = lineTotal;
    let namePart = line;

    if (qtyTimesPrice) {
      quantity = Number(qtyTimesPrice[1]) || 1;
      unitPrice = toNumber(qtyTimesPrice[2]);
      namePart = line.slice(0, qtyTimesPrice.index).trim();
    } else {
      const leadingQty = line.match(LEADING_QTY);
      namePart = line.slice(0, trailingPrice.index).trim();
      if (leadingQty && namePart.startsWith(leadingQty[0].trim())) {
        quantity = Number(leadingQty[1]) || 1;
        namePart = namePart.slice(leadingQty[0].length).trim();
        unitPrice = quantity > 0 ? lineTotal / quantity : lineTotal;
      }
    }

    // Strip stray currency symbols/punctuation left over at the edges.
    namePart = namePart.replace(/^[\s\-*.:]+|[\s\-*.:]+$/g, "");
    namePart = namePart.replace(/[₹$€£]/g, "").trim();

    if (namePart.length < 2) continue;
    // A bare number with no name (e.g. an accidental OCR artifact line).
    if (/^\d+$/.test(namePart)) continue;

    items.push({
      itemName: titleCase(namePart),
      quantity: Math.max(1, quantity),
      unitPrice: Math.max(0, Number(unitPrice.toFixed(2))),
      lineTotal: Math.max(0, Number(lineTotal.toFixed(2))),
      sourceLine: line,
    });
  }

  return { storeName, date, items, grandTotal };
}

function titleCase(s: string): string {
  if (s === s.toUpperCase() && /[A-Z]/.test(s)) {
    // Receipt text is often ALL CAPS — make it easier to read/edit.
    return s
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return s;
}
