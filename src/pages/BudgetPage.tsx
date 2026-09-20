import { useEffect, useMemo, useState } from "react";
import { Alert, Box, Button, Card, CardContent, Grid, MenuItem, TextField, Typography } from "@mui/material";
import Stack from "../components/common/Stack";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import * as budgetService from "../services/budgetService";
import { formatCurrency } from "../lib/currency";
import { getFriendlyErrorMessage } from "../lib/errors";
import type { Budget } from "../types";
import { PageHeader, Reveal } from "../components/common/Motion";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function BudgetPage() {
  const { user, profile } = useAuth();
  const { trips, currentBudget, refreshBudget } = useShoppingData();
  const { showToast } = useToast();
  const currency = profile?.currency || "INR";

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [amountInput, setAmountInput] = useState("");
  const [budget, setBudget] = useState<Budget | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadingBudget, setLoadingBudget] = useState(false);

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;

  useEffect(() => {
    if (isCurrentMonth && currentBudget) {
      setBudget(currentBudget);
      setAmountInput(String(currentBudget.amount));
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
      .finally(() => !cancelled && setLoadingBudget(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, year, month, currentBudget, isCurrentMonth]);

  const spent = useMemo(() => {
    return trips
      .filter((t) => {
        const d = parseISO(t.shoppingDate);
        return d.getFullYear() === year && d.getMonth() + 1 === month;
      })
      .reduce((s, t) => s + t.grandTotal, 0);
  }, [trips, year, month]);

  const pct = budget?.amount ? Math.min(150, (spent / budget.amount) * 100) : 0;

  const handleSave = async () => {
    if (!user) return;
    const amount = Number(amountInput);
    if (!(amount >= 0)) {
      showToast("Enter a valid budget amount", "error");
      return;
    }
    setSaving(true);
    try {
      await budgetService.setBudget(user.uid, year, month, amount);
      if (isCurrentMonth) await refreshBudget();
      const updated = await budgetService.getBudget(user.uid, year, month);
      setBudget(updated);
      showToast("Budget saved");
    } catch (e) {
      showToast(getFriendlyErrorMessage(e, "Unable to save budget."), "error");
    } finally {
      setSaving(false);
    }
  };

  const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 3 + i);

  return (
    <Box sx={{ maxWidth: 640, mx: "auto" }}>
      <PageHeader title="Budget" subtitle="Set a monthly shopping budget and track how much of it you've used." />

      <Reveal delay={0.05}>
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="flex-end">
            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField label="Month" select fullWidth value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {MONTH_NAMES.map((m, i) => (
                  <MenuItem key={m} value={i + 1}>
                    {m}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField label="Year" select fullWidth value={year} onChange={(e) => setYear(Number(e.target.value))}>
                {years.map((y) => (
                  <MenuItem key={y} value={y}>
                    {y}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Monthly budget"
                type="number"
                fullWidth
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                disabled={loadingBudget}
              />
            </Grid>
            <Grid size={12}>
              <Button variant="contained" onClick={handleSave} disabled={saving}>
                {saving ? "Saving…" : "Save Budget"}
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
      </Reveal>

      {budget && budget.amount > 0 && (
        <Reveal delay={0.1}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
              {MONTH_NAMES[month - 1]} {year}
            </Typography>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
              <Typography color="text.secondary">Budget</Typography>
              <Typography fontWeight={600}>{formatCurrency(budget.amount, currency)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
              <Typography color="text.secondary">Spent</Typography>
              <Typography fontWeight={600}>{formatCurrency(spent, currency)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 1.5 }}>
              <Typography color="text.secondary">Remaining</Typography>
              <Typography fontWeight={600} color={budget.amount - spent < 0 ? "error.main" : "success.main"}>
                {formatCurrency(budget.amount - spent, currency)}
              </Typography>
            </Stack>
            <Box sx={{ width: "100%", height: 10, borderRadius: 99, bgcolor: "action.hover", overflow: "hidden" }}>
              <Box
                component={motion.div}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, pct)}%` }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                sx={{
                  height: "100%",
                  borderRadius: 99,
                  bgcolor: pct >= 100 ? "error.main" : pct >= 85 ? "warning.main" : "success.main",
                }}
              />
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
              {Math.min(999, pct).toFixed(0)}% used
            </Typography>

            {spent > budget.amount ? (
              <Alert severity="error" sx={{ mt: 2 }}>
                You have exceeded your monthly shopping budget by {formatCurrency(spent - budget.amount, currency)}.
              </Alert>
            ) : pct >= 85 ? (
              <Alert severity="warning" sx={{ mt: 2 }}>
                You have used {pct.toFixed(0)}% of your monthly shopping budget.
              </Alert>
            ) : (
              <Alert severity="success" sx={{ mt: 2 }}>
                You're on track — {formatCurrency(budget.amount - spent, currency)} remaining this month.
              </Alert>
            )}
          </CardContent>
        </Card>
        </Reveal>
      )}

      {budget && budget.amount === 0 && (
        <Alert severity="info">Set a budget amount above to start tracking against it for {MONTH_NAMES[month - 1]} {year}.</Alert>
      )}

      {!budget && !loadingBudget && (
        <Alert severity="info">No budget set for {MONTH_NAMES[month - 1]} {year} yet.</Alert>
      )}

      <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: "block" }}>
        Formatted as {format(new Date(year, month - 1, 1), "MMMM yyyy")}
      </Typography>
    </Box>
  );
}
