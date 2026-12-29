import { useMemo, useState } from "react";
import { Box, Button, Card, MenuItem, TextField, Typography } from "@mui/material";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import { addMonths, format, isSameMonth, parseISO, startOfMonth } from "date-fns";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import { categoryTotals, groupAmounts, sumTrips } from "../lib/bill";
import { formatCurrency, formatNumber } from "../lib/currency";
import { DATE_RANGE_OPTIONS, isWithinRange, resolveDateRange } from "../lib/dateRanges";
import type { DateRangePreset, ShoppingTrip } from "../types";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/common/PageHeader";
import StatStrip from "../components/common/StatStrip";
import { ColumnChart, RankBars, type Column } from "../components/common/Charts";
import { DashboardSkeleton } from "../components/common/LoadingState";

/** One column per month from the first trip to the last, so quiet months show as gaps. At most 24. */
function monthlyColumns(trips: ShoppingTrip[]): Column[] {
  if (trips.length === 0) return [];
  const totals = new Map<string, number>();
  for (const t of trips) totals.set(t.shoppingDate.slice(0, 7), (totals.get(t.shoppingDate.slice(0, 7)) || 0) + t.grandTotal);
  const keys = [...totals.keys()].sort();
  const last = startOfMonth(parseISO(`${keys[keys.length - 1]}-01`));
  const months: Date[] = [];
  for (let d = parseISO(`${keys[0]}-01`); d <= last; d = addMonths(d, 1)) months.push(d);
  const shown = months.slice(-24);
  const manyYears = shown.length > 12 || shown[0].getFullYear() !== last.getFullYear();
  return shown.map((d) => ({
    label: manyYears && shown.length > 12 ? format(d, "MMMMM") : format(d, "MMM"),
    name: format(d, "MMMM yyyy"),
    amount: totals.get(format(d, "yyyy-MM")) || 0,
    current: isSameMonth(d, new Date()),
  }));
}

export default function ReportsPage() {
  const { profile } = useAuth();
  const { trips, loading } = useShoppingData();
  const { showError } = useToast();
  const currency = profile?.currency || "INR";
  const fmt = (v: number) => formatCurrency(v, currency);

  const [preset, setPreset] = useState<DateRangePreset>("thisYear");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const inRange = useMemo(() => {
    const range = resolveDateRange(preset, { start: customStart, end: customEnd });
    return trips.filter((t) => isWithinRange(t.shoppingDate, range));
  }, [trips, preset, customStart, customEnd]);

  const report = useMemo(() => {
    const amounts = inRange.map((t) => t.grandTotal);
    const total = sumTrips(inRange);
    return {
      total,
      count: inRange.length,
      average: inRange.length ? total / inRange.length : 0,
      highest: amounts.length ? Math.max(...amounts) : 0,
      lowest: amounts.length ? Math.min(...amounts) : 0,
      months: monthlyColumns(inRange),
      categories: categoryTotals(inRange),
      stores: groupAmounts(inRange.map((t) => ({ name: t.storeName, amount: t.grandTotal }))),
    };
  }, [inRange]);

  if (loading) return <DashboardSkeleton />;

  const exportCsv = async () => {
    try {
      const { exportHistoryToCsv } = await import("../lib/exportBill");
      exportHistoryToCsv(inRange);
    } catch (e) {
      showError(e, "We couldn't create that file. Check your connection and try again.");
    }
  };

  const panel = { p: { xs: 2, sm: 3 }, minWidth: 0 };

  return (
    <>
      <PageHeader
        title="Reports"
        description="Where your money goes, by month, category and shop."
        action={
          <>
            <TextField label="Date range" select value={preset} onChange={(e) => setPreset(e.target.value as DateRangePreset)} sx={{ width: { xs: "100%", sm: 176 } }}>
              {DATE_RANGE_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </TextField>
            {preset === "custom" && (
              <>
                <TextField label="From" type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} sx={{ flex: { xs: 1, sm: "none" }, width: { sm: 168 } }} />
                <TextField label="To" type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} sx={{ flex: { xs: 1, sm: "none" }, width: { sm: 168 } }} />
              </>
            )}
            {inRange.length > 0 && (
              <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={exportCsv} sx={{ minHeight: 48 }}>
                Export CSV
              </Button>
            )}
          </>
        }
      />

      {inRange.length === 0 ? (
        <Card>
          {trips.length === 0 ? (
            <EmptyState title="No spending to report yet" description="Add a trip and this page will show where the money goes." action={<Button component={RouterLink} to="/shopping/new" variant="contained">Add trip</Button>} />
          ) : (
            <EmptyState title="No trips in these dates" description="Pick a longer range, or look at everything you've logged." action={<Button variant="contained" onClick={() => { setPreset("all"); setCustomStart(""); setCustomEnd(""); }}>Show all time</Button>} />
          )}
        </Card>
      ) : (
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, "& > .full": { gridColumn: "1 / -1" } }}>
          <Box className="full">
            <StatStrip
              stats={[
                { label: "Total spent", value: fmt(report.total) },
                { label: "Trips", value: formatNumber(report.count) },
                { label: "Average trip", value: fmt(report.average) },
                { label: "Biggest trip", value: fmt(report.highest) },
                { label: "Smallest trip", value: fmt(report.lowest) },
              ]}
            />
          </Box>
          <Card className="full" sx={panel}>
            <Typography variant="h2">Spending by month</Typography>
            <ColumnChart data={report.months} currency={currency} height={264} caption="Spending by month" />
          </Card>
          <Card sx={panel}>
            <Typography variant="h2">Spending by category</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
              Item prices, before discounts, tax and charges.
            </Typography>
            <RankBars data={report.categories} currency={currency} caption="Spending by category" />
          </Card>
          <Card sx={panel}>
            <Typography variant="h2">Spending by shop</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
              {report.stores.length > 10 ? `Your top 10 of ${report.stores.length} shops, by bill total.` : "Bill totals."}
            </Typography>
            <RankBars data={report.stores.slice(0, 10)} total={report.total} currency={currency} caption="Spending by shop" />
          </Card>
        </Box>
      )}
    </>
  );
}
