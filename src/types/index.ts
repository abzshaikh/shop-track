// Central type definitions for the Shopping Management application.
// Monetary values are always stored as plain numbers (never formatted strings).

export type Currency = "INR" | "USD" | "EUR" | "GBP" | "AED";

export const CURRENCIES: { code: Currency; symbol: string; label: string }[] = [
  { code: "INR", symbol: "₹", label: "Indian Rupee" },
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "AED", symbol: "د.إ", label: "UAE Dirham" },
];

export const DEFAULT_CATEGORIES = [
  "Groceries",
  "Vegetables",
  "Fruits",
  "Meat",
  "Dairy",
  "Beverages",
  "Snacks",
  "Household",
  "Personal Care",
  "Electronics",
  "Clothing",
  "Other",
] as const;

export const UNITS = [
  "Piece",
  "Kg",
  "Gram",
  "Litre",
  "ml",
  "Pack",
  "Box",
  "Bottle",
  "Dozen",
  "Other",
] as const;
export type Unit = (typeof UNITS)[number];

export type DiscountType = "fixed" | "percentage";

export interface UserProfile {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarText?: string; // initials fallback
  avatarUrl?: string;
  currency: Currency;
  defaultTaxPercentage: number;
  monthlyBudget?: number;
  createdAt: number;
  updatedAt: number;
}

export interface ShoppingItem {
  id: string;
  itemName: string;
  category: string;
  quantity: number;
  unit: Unit;
  unitPrice: number;
  total: number; // quantity * unitPrice, always derived via calculations.ts
  notes?: string;
}

export interface ShoppingTrip {
  id: string;
  userId: string;
  title: string;
  storeName: string;
  shoppingDate: string; // ISO date string (yyyy-MM-dd)
  items: ShoppingItem[];
  subtotal: number;
  discountType: DiscountType;
  discountValue: number; // raw input value (amount or percent)
  discountAmount: number; // resolved amount
  taxPercentage: number;
  taxAmount: number;
  otherCharges: number;
  grandTotal: number;
  notes?: string;
  isRecurring?: boolean;
  recurringFrequency?: "weekly" | "monthly" | null;
  createdAt: number;
  updatedAt: number;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  isDefault?: boolean;
  createdAt: number;
}

export interface SavedItem {
  id: string;
  userId: string;
  name: string;
  category: string;
  defaultUnit: Unit;
  lastPrice: number;
  priceHistory: { date: string; price: number; store: string }[];
  createdAt: number;
  updatedAt: number;
}

export interface Budget {
  id: string; // `${year}-${month}` e.g. 2026-08
  userId: string;
  month: number; // 1-12
  year: number;
  amount: number;
  createdAt: number;
  updatedAt: number;
}

export interface ShoppingListItem {
  id: string;
  itemName: string;
  category: string;
  quantity: number;
  unit: Unit;
  estimatedPrice?: number;
  purchased: boolean;
  notes?: string;
}

export interface ShoppingList {
  id: string;
  userId: string;
  title: string;
  notes?: string;
  items: ShoppingListItem[];
  createdAt: number;
  updatedAt: number;
}

export type DateRangePreset =
  | "today"
  | "thisWeek"
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "custom"
  | "all";
