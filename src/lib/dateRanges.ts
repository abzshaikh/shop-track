import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subMonths,
  format,
  parseISO,
} from "date-fns";
import type { DateRangePreset } from "../types";

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

export function resolveDateRange(
  preset: DateRangePreset,
  custom?: { start: string; end: string }
): DateRange {
  const now = new Date();
  switch (preset) {
    case "today":
      return { start: startOfDay(now), end: endOfDay(now) };
    case "thisWeek":
      return { start: startOfWeek(now), end: endOfWeek(now) };
    case "thisMonth":
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case "lastMonth": {
      const lm = subMonths(now, 1);
      return { start: startOfMonth(lm), end: endOfMonth(lm) };
    }
    case "thisYear":
      return { start: startOfYear(now), end: endOfYear(now) };
    case "custom":
      return {
        start: custom?.start ? startOfDay(new Date(custom.start)) : null,
        end: custom?.end ? endOfDay(new Date(custom.end)) : null,
      };
    case "all":
    default:
      return { start: null, end: null };
  }
}

export function isWithinRange(dateIso: string, range: DateRange): boolean {
  if (!range.start && !range.end) return true;
  const d = new Date(dateIso);
  if (range.start && d < range.start) return false;
  if (range.end && d > range.end) return false;
  return true;
}

export const DATE_RANGE_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: "all", label: "All time" },
  { value: "today", label: "Today" },
  { value: "thisWeek", label: "This week" },
  { value: "thisMonth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "thisYear", label: "This year" },
  { value: "custom", label: "Custom dates" },
];

export function dateRangeLabel(preset: DateRangePreset, start = "", end = ""): string {
  if (preset !== "custom") return DATE_RANGE_OPTIONS.find((o) => o.value === preset)?.label ?? "";
  const day = (iso: string) => format(parseISO(iso), "d MMM yyyy");
  if (start && end) return `${day(start)} to ${day(end)}`;
  if (start) return `from ${day(start)}`;
  if (end) return `up to ${day(end)}`;
  return "Custom dates";
}
