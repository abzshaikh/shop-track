import { useMemo } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Card, Link, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { differenceInCalendarDays, endOfMonth, format, isSameMonth, isThisYear, parseISO, subMonths } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { WIDE } from "../contexts/ThemeModeContext";
import { buildBill, sumTrips } from "../lib/bill";
import { formatCurrency, formatNumber, pluralise } from "../lib/currency";
import PageHeader from "../components/common/PageHeader";
import EmptyState from "../components/common/EmptyState";
import StatStrip from "../components/common/StatStrip";
import TripRow from "../components/common/TripRow";
import { BudgetMeter, ColumnChart } from "../components/common/Charts";
import { DashboardSkeleton } from "../components/common/LoadingState";
import { Receipt, ReceiptLine, ReceiptRule, ReceiptTotal } from "../components/common/Receipt";

function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const { profile } = useAuth();
  const { trips, currentBudget, loading } = useShoppingData();
  const currency = profile?.currency || "INR";
  const fmt = (v: number) => formatCurrency(v, currency);
  const now = new Date();
  const monthName = format(now, "MMMM");

  const data = useMemo(() => {
    const today = new Date();
    const inMonth = (d: Date) => trips.filter((t) => isSameMonth(parseISO(t.shoppingDate), d));
    const thisMonth = inMonth(today);
    const latest = trips[0]; // trips arrive newest first
    const billMonth = thisMonth.length || !latest ? today : parseISO(latest.shoppingDate);
    const total = sumTrips(trips);
    return {
      latest,
      billMonth,
      bill: buildBill(thisMonth.length ? thisMonth : inMonth(billMonth)),
      spentThisMonth: sumTrips(thisMonth),
      hasThisMonth: thisMonth.length > 0,
      total,
      year: sumTrips(trips.filter((t) => isThisYear(parseISO(t.shoppingDate)))),
      average: trips.length ? total / trips.length : 0,
      months: Array.from({ length: 12 }, (_, i) => {
        const d = subMonths(today, 11 - i);
        return { label: format(d, "MMM"), name: format(d, "MMMM yyyy"), amount: sumTrips(inMonth(d)), current: i === 11 };
      }),
    };
  }, [trips]);

  if (loading) return <DashboardSkeleton />;

  const { bill, latest } = data;
  const budget = currentBudget?.amount ?? 0;
  const left = budget - data.spentThisMonth;
  const daysLeft = differenceInCalendarDays(endOfMonth(now), now) + 1;

  return (
    <>
      <PageHeader
        title={`${greeting(now.getHours())}${profile?.firstName ? `, ${profile.firstName}` : ""}`}
        tabTitle="Dashboard"
        description={
          trips.length === 0
            ? "Your bills, monthly spending and budget will collect here."
            : data.hasThisMonth
              ? `You've spent ${fmt(data.spentThisMonth)} so far in ${monthName}.`
              : `Nothing logged in ${monthName} yet. Here is your most recent month.`
        }
      />

      {trips.length === 0 ? (
        <Receipt feed sx={{ maxWidth: 560, mx: "auto" }} label="Your first bill">
          <EmptyState
            title="Your first bill goes here"
            description="Add what you bought and ShopTrack totals it up, then keeps track of every month after that."
            action={
              <Button component={RouterLink} to="/shopping/new" variant="contained" startIcon={<AddIcon />}>
                Add trip
              </Button>
            }
          />
        </Receipt>
      ) : (
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 5fr) minmax(0, 7fr)" } }}>
          <Receipt feed sx={{ alignSelf: "start" }} label={`${format(data.billMonth, "MMMM yyyy")} bill`}>
            <Typography variant="h2" sx={{ fontSize: "1.5rem" }}>
              {format(data.billMonth, "MMMM yyyy")}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {pluralise(bill.trips, "trip")} to {pluralise(bill.stores, "shop")}
            </Typography>
            <ReceiptRule />
            {bill.lines.map((l) => (
              <ReceiptLine key={l.name} label={l.name} amount={fmt(l.amount)} />
            ))}
            {(bill.discount > 0 || bill.tax > 0 || bill.charges > 0) && <ReceiptRule />}
            {bill.discount > 0 && <ReceiptLine muted label="Discounts" amount={`−${fmt(bill.discount)}`} />}
            {bill.tax > 0 && <ReceiptLine muted label="Tax" amount={fmt(bill.tax)} />}
            {bill.charges > 0 && <ReceiptLine muted label="Other charges" amount={fmt(bill.charges)} />}
            <ReceiptRule />
            <ReceiptTotal amount={fmt(bill.total)} />
          </Receipt>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
            <Card sx={{ p: { xs: 2, sm: 3 }, flex: 1, display: "flex", flexDirection: "column" }}>
              <Typography variant="h2">Spending by month</Typography>
              <ColumnChart data={data.months} currency={currency} height="fill" caption="Spending in each of the last 12 months" />
            </Card>

            <Card sx={{ p: { xs: 2, sm: 3 } }}>
              <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 2 }}>
                <Typography variant="h2">{monthName} budget</Typography>
                <Link component={RouterLink} to="/budget" sx={{ py: 1.25, my: -1.25 }}>
                  {budget > 0 ? "Change budget" : "Set budget"}
                </Link>
              </Box>
              {budget > 0 ? (
                <>
                  <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 1, mt: 2, mb: 1.5 }}>
                    <Typography component="span" sx={{ fontSize: "1.5rem", fontWeight: 600, lineHeight: 1.2, ...WIDE }}>
                      {fmt(Math.abs(left))}
                    </Typography>
                    <Typography component="span" color="text.secondary">
                      {left >= 0 ? "left" : "over"}, out of {fmt(budget)}
                    </Typography>
                  </Box>
                  <BudgetMeter spent={data.spentThisMonth} budget={budget} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {left > 0 ? `About ${fmt(left / daysLeft)} a day for the ${daysLeft === 1 ? "last day" : `next ${daysLeft} days`}.` : left === 0 ? "Budget fully used." : `${monthName} has gone past its budget.`}
                  </Typography>
                </>
              ) : (
                <Typography color="text.secondary" sx={{ mt: 1 }}>
                  Set a monthly amount to see how much is left as you shop.
                </Typography>
              )}
            </Card>
          </Box>

          <Box sx={{ gridColumn: "1 / -1", display: "grid", gap: 3, minWidth: 0 }}>
            <StatStrip
              stats={[
                { label: "All time", value: fmt(data.total) },
                { label: format(now, "yyyy"), value: fmt(data.year) },
                { label: "Trips logged", value: formatNumber(trips.length) },
                { label: "Average trip", value: fmt(data.average) },
                { label: "Last trip", value: fmt(latest.grandTotal), note: format(parseISO(latest.shoppingDate), "d MMM yyyy") },
              ]}
            />
            <Card>
              <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 2, px: { xs: 2, sm: 3 }, pt: 2.5, pb: 1.5 }}>
                <Typography variant="h2">Recent trips</Typography>
                <Link component={RouterLink} to="/history" sx={{ py: 1.25, my: -1.25 }}>
                  View all trips
                </Link>
              </Box>
              {trips.slice(0, 5).map((trip) => (
                <TripRow key={trip.id} trip={trip} currency={currency} />
              ))}
            </Card>
          </Box>
        </Box>
      )}
    </>
  );
}
