// Lightweight assertion-based test for the calculation utilities — run with
// `npx tsx src/lib/calculations.test.ts`. Not wired into a test runner
// framework to avoid adding a new dependency for a handful of pure-function
// checks, but covers the scenarios called out in the spec: multiple items,
// percentage/fixed discount, tax, other charges, zero values, and decimals.
import {
  calcItemTotal,
  calcSubtotal,
  calcDiscountAmount,
  calcTaxAmount,
  calcGrandTotal,
  computeTripTotals,
} from "../src/lib/calculations";

let passed = 0;
let failed = 0;

function assertEqual(actual: number, expected: number, label: string) {
  if (Math.abs(actual - expected) > 0.0001) {
    console.error(`FAIL ${label}: expected ${expected}, got ${actual}`);
    failed++;
  } else {
    console.log(`OK   ${label}`);
    passed++;
  }
}

// Quantity x price
assertEqual(calcItemTotal(2, 60), 120, "2 x 60 = 120");
assertEqual(calcItemTotal(5, 70), 350, "5 x 70 = 350");
assertEqual(calcItemTotal(12, 7), 84, "12 x 7 = 84");

// Decimal quantities and prices
assertEqual(calcItemTotal(1.5, 99.99), 149.99, "1.5 x 99.99 rounds to 149.99");
assertEqual(calcItemTotal(0.5, 200), 100, "0.5 x 200 = 100");
assertEqual(calcItemTotal(1.333, 3), 4, "1.333 x 3 rounds correctly");

// Zero values
assertEqual(calcItemTotal(0, 100), 0, "0 qty -> 0 total");
assertEqual(calcItemTotal(5, 0), 0, "0 price -> 0 total");
assertEqual(calcItemTotal(-3, 10), 0, "negative qty clamped to 0");

// Multiple items subtotal (matches spec example: Milk 120 + Rice 350 + Eggs 84 = 554)
const items = [{ total: 120 }, { total: 350 }, { total: 84 }];
assertEqual(calcSubtotal(items), 554, "subtotal of 120+350+84 = 554");

// Fixed discount
assertEqual(calcDiscountAmount(1000, "fixed", 100), 100, "fixed discount 100 on 1000");
assertEqual(calcDiscountAmount(500, "fixed", 800), 500, "fixed discount capped at subtotal");

// Percentage discount (spec example: 1000 subtotal, 10% -> 100)
assertEqual(calcDiscountAmount(1000, "percentage", 10), 100, "10% discount on 1000 = 100");
assertEqual(calcDiscountAmount(554, "percentage", 100), 554, "100% discount = full subtotal");

// Tax (spec example: 1000 subtotal, 5% tax -> 50, grand total 1050 with no discount/charges)
assertEqual(calcTaxAmount(1000, 0, 5), 50, "5% tax on 1000 = 50");
assertEqual(calcGrandTotal(1000, 0, 50, 0), 1050, "grand total 1000 - 0 + 50 + 0 = 1050");

// Full worked example from spec: subtotal 554, discount 20 (fixed), tax 0, other charges 10 -> 544
{
  const totals = computeTripTotals(items, "fixed", 20, 0, 10);
  assertEqual(totals.subtotal, 554, "worked example subtotal");
  assertEqual(totals.discountAmount, 20, "worked example discount");
  assertEqual(totals.taxAmount, 0, "worked example tax");
  assertEqual(totals.grandTotal, 544, "worked example grand total = 544");
}

// Another worked example: subtotal 1000, discount 100 (fixed), tax 45, delivery 50 -> 995
{
  const totals = computeTripTotals([{ total: 1000 }], "fixed", 100, 5, 50);
  // tax is applied on (subtotal - discount) = 900 * 5% = 45
  assertEqual(totals.taxAmount, 45, "tax computed on post-discount amount");
  assertEqual(totals.grandTotal, 995, "1000 - 100 + 45 + 50 = 995");
}

// Grand total never goes negative even with a huge "other charges" underflow scenario reversed
assertEqual(calcGrandTotal(0, 0, 0, 0), 0, "all-zero grand total is 0");

// Tax cannot be negative (guarded by Math.max(0, ...) upstream in the UI, but calc itself clamps)
assertEqual(calcTaxAmount(1000, 0, -10), 0, "negative tax percentage clamped to 0");

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
