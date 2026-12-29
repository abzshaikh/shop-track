import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Alert, Box, Button, Card, InputAdornment, MenuItem, Skeleton, TextField, Typography } from "@mui/material";
import { differenceInCalendarDays, endOfMonth, parseISO } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import { WIDE } from "../contexts/ThemeModeContext";
import * as budgetService from "../services/budgetService";
import { sumTrips } from "../lib/bill";
import { formatCurrency } from "../lib/currency";
import { getFriendlyErrorMessage } from "../lib/errors";
import { CURRENCIES, type Budget } from "../types";
import BusyButton from "../components/common/BusyButton";
import PageHeader from "../components/common/PageHeader";
import { BudgetMeter } from "../components/common/Charts";
import { ReceiptLine, ReceiptRule } from "../components/common/Receipt";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function BudgetPage() {
  const { user, profile } = useAuth();
  const { trips, currentBudget, refreshBudget } = useShoppingData();
  const { showToast, showError } = useToast();
  const currency = profile?.currency || "INR";
  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? currency;
  const fmt = (v: number) => formatCurrency(v, currency);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [amountInput, setAmountInput] = useState("");
  const [amountError, setAmountError] = useState(false);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadingBudget, setLoadingBudget] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;

  useEffect(() => {
    setAmountError(false);
    setLoadError(null);
    if (isCurrentMonth && currentBudget) {
      setBudget(currentBudget);
      setAmountInput(String(currentBudget.amount));
      setLoadingBudget(false);
      return;
    }
    if (!user) return;
    let cancelled = false;
    setLoadingBudget(true);
    budgetService
      .getBudget(user.uid, year, month)
      .then((b) => {
        if (cancelled) return;
        setBudget(b);
        setAmountInput(b ? String(b.amount) : "");
      })
      .catch((e) => {
        if (cancelled) return;
        setBudget(null);
        setLoadError(getFriendlyErrorMessage(e, "We couldn't load this month's budget. Check your connection and try again."));
      })
      .finally(() => !cancelled && setLoadingBudget(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, year, month, currentBudget, isCurrentMonth, attempt]);

  const spent = useMemo(
    () =>
      sumTrips(
        trips.filter((t) => {
          const d = parseISO(t.shoppingDate);
          return d.getFullYear() === year && d.getMonth() + 1 === month;
        })
      ),
    [trips, year, month]
  );

  const amountInvalid = () => amountInput.trim() === "" || !(Number(amountInput) >= 0);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (amountInvalid()) {
      setAmountError(true);
      return;
    }
    if (!user || saving) return;
    setSaving(true);
    try {
      await budgetService.setBudget(user.uid, year, month, Number(amountInput));
      if (isCurrentMonth) await refreshBudget();
      setBudget(await budgetService.getBudget(user.uid, year, month));
      showToast("Budget saved");
    } catch (err) {
      showError(err, "We couldn't save this budget. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 3 + i);
  const monthLabel = `${MONTH_NAMES[month - 1]} ${year}`;
  const amount = budget?.amount ?? 0;
  const left = amount - spent;
  const pct = amount > 0 ? (spent / amount) * 100 : 0;
  const daysLeft = differenceInCalendarDays(endOfMonth(now), now) + 1;

  return (
    <>
      <PageHeader title="Budget" description="Set how much you want to spend on shopping each month." />

      <Box sx={{ display: "grid", gap: 3, alignItems: "start", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 5fr) minmax(0, 7fr)" } }}>
        <Card component="form" noValidate onSubmit={handleSave} sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "3fr 2fr" }}>
            <TextField label="Month" select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTH_NAMES.map((m, i) => (
                <MenuItem key={m} value={i + 1}>
                  {m}
                </MenuItem>
              ))}
            </TextField>
            <TextField label="Year" select value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {years.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Monthly budget"
              type="number"
              required
              value={amountInput}
              onChange={(e) => { setAmountInput(e.target.value); setAmountError(false); }}
              onFocus={() => setAmountError(false)}
              onBlur={() => setAmountError(amountInput !== "" && amountInvalid())}
              error={amountError}
              helperText={amountError ? "Enter an amount of 0 or more." : undefined}
              placeholder="e.g. 8000"
              slotProps={{ htmlInput: { min: 0, step: "any", inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">{symbol}</InputAdornment> } }}
              sx={{ gridColumn: "1 / -1" }}
            />
          </Box>
          <BusyButton type="submit" busy={saving} busyLabel="Saving…" sx={{ mt: 3 }}>
            Save budget
          </BusyButton>
        </Card>

        <Card component="section" aria-label={`${monthLabel} budget`} sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h2">{monthLabel}</Typography>
          {loadingBudget ? (
            <Box role="status" aria-label="Loading budget" className="loader-delay" sx={{ mt: 2 }}>
              <Skeleton variant="rounded" height={44} width="60%" />
              <Skeleton variant="rounded" height={12} sx={{ my: 2 }} />
              <Skeleton variant="rounded" height={72} />
            </Box>
          ) : loadError ? (
            <Alert severity="error" sx={{ mt: 2 }} action={<Button size="small" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}>
              {loadError}
            </Alert>
          ) : amount > 0 ? (
            <>
              <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 1, mt: 2, mb: 2 }}>
                <Typography component="span" sx={{ fontSize: { xs: "2rem", sm: "2.5rem" }, fontWeight: 600, lineHeight: 1.1, ...WIDE }}>
                  {fmt(Math.abs(left))}
                </Typography>
                <Typography component="span" color="text.secondary">
                  {left >= 0 ? "left to spend" : "over budget"}
                </Typography>
              </Box>
              <BudgetMeter spent={spent} budget={amount} />
              <Box sx={{ mt: 3 }}>
                <ReceiptLine label="Budget" amount={fmt(amount)} />
                <ReceiptLine label="Spent" amount={fmt(spent)} />
                <ReceiptLine label="Used" amount={`${Math.round(pct)}%`} />
              </Box>
              <ReceiptRule />
              <Typography color="text.secondary">
                {left < 0
                  ? "Raise the budget if this is the new normal, or check your reports to see what pushed it up."
                  : isCurrentMonth
                    ? pct >= 85
                      ? `That's close to the limit. About ${fmt(left / daysLeft)} a day will get you to the end of the month.`
                      : `About ${fmt(left / daysLeft)} a day keeps you on budget to the end of the month.`
                    : "This month finished inside its budget."}
              </Typography>
            </>
          ) : (
            <Typography color="text.secondary" sx={{ mt: 1, maxWidth: "50ch" }}>
              No budget set. {spent > 0 ? `You spent ${fmt(spent)} this month, which is a good place to start.` : "Enter an amount and this will show what's left as you shop."}
            </Typography>
          )}
        </Card>
      </Box>
    </>
  );
}
