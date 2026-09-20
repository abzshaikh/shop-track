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
