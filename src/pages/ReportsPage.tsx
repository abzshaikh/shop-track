import { useMemo, useState } from "react";
import { Box, Card, CardContent, Grid, MenuItem, TextField, Typography, useMediaQuery, useTheme } from "@mui/material";
import Stack from "../components/common/Stack";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { format, parseISO } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { formatCurrency } from "../lib/currency";
import { resolveDateRange, isWithinRange } from "../lib/dateRanges";
import type { DateRangePreset } from "../types";
import StatCard from "../components/common/StatCard";
import EqualizerOutlinedIcon from "@mui/icons-material/EqualizerOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import TrendingDownOutlinedIcon from "@mui/icons-material/TrendingDownOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import { CardListSkeleton } from "../components/common/LoadingState";
import { PageHeader, Reveal, StaggerGroup, StaggerItem } from "../components/common/Motion";

const PIE_COLORS = ["#0E7B5B", "#E08A2C", "#4C7CF3", "#E85D75", "#8E5CD9", "#25A9A0", "#F08A5D", "#6C7A89", "#B76CE0", "#57BFA2"];

export default function ReportsPage() {
  const { profile } = useAuth();
  const { trips, loading } = useShoppingData();
  const currency = profile?.currency || "INR";
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [preset, setPreset] = useState<DateRangePreset>("thisYear");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const filteredTrips = useMemo(() => {
    const range = resolveDateRange(preset, { start: customStart, end: customEnd });
    return trips.filter((t) => isWithinRange(t.shoppingDate, range));
  }, [trips, preset, customStart, customEnd]);

  const summary = useMemo(() => {
    const total = filteredTrips.reduce((s, t) => s + t.grandTotal, 0);
    const count = filteredTrips.length;
    const average = count > 0 ? total / count : 0;
    const highest = filteredTrips.reduce((m, t) => Math.max(m, t.grandTotal), 0);
    const lowestArr = filteredTrips.map((t) => t.grandTotal);
    const lowest = lowestArr.length ? Math.min(...lowestArr) : 0;
    return { total, count, average, highest, lowest };
  }, [filteredTrips]);

  const monthlyData = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of filteredTrips) {
      const key = format(parseISO(t.shoppingDate), "MMM yyyy");
      map.set(key, (map.get(key) || 0) + t.grandTotal);
    }
    return Array.from(map.entries())
      .map(([month, amount]) => ({ month, amount, sortKey: parseMonthKey(month) }))
      .sort((a, b) => a.sortKey - b.sortKey)
      .map(({ month, amount }) => ({ month, amount }));
  }, [filteredTrips]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of filteredTrips) {
      for (const it of t.items) {
        map.set(it.category, (map.get(it.category) || 0) + it.total);
      }
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTrips]);

  const storeData = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of filteredTrips) {
      map.set(t.storeName, (map.get(t.storeName) || 0) + t.grandTotal);
    }
    return Array.from(map.entries())
      .map(([store, amount]) => ({ store, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);
  }, [filteredTrips]);

  if (loading) {
    return (
      <Box>
        <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
          Reports & Analytics
        </Typography>
        <CardListSkeleton count={4} />
      </Box>
    );
  }

  const fmt = (v: number) => formatCurrency(v, currency);

  return (
    <Box>
      <PageHeader
        title="Reports & Analytics"
        subtitle="See where your money goes, by month, category, and store."
        action={
          <Stack direction="row" spacing={1.5}>
            <TextField label="Date range" select size="small" value={preset} onChange={(e) => setPreset(e.target.value as DateRangePreset)} sx={{ minWidth: 160 }}>
              <MenuItem value="all">All time</MenuItem>
              <MenuItem value="today">Today</MenuItem>
              <MenuItem value="thisWeek">This week</MenuItem>
              <MenuItem value="thisMonth">This month</MenuItem>
              <MenuItem value="lastMonth">Last month</MenuItem>
              <MenuItem value="thisYear">This year</MenuItem>
              <MenuItem value="custom">Custom range</MenuItem>
            </TextField>
            {preset === "custom" && (
              <>
                <TextField label="From" type="date" size="small" value={customStart} onChange={(e) => setCustomStart(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
                <TextField label="To" type="date" size="small" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
              </>
            )}
          </Stack>
        }
      />

      <StaggerGroup>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StaggerItem sx={{ height: "100%" }}>
            <StatCard label="Trips" value={String(summary.count)} raw={summary.count} format={(v) => String(Math.round(v))} icon={ShoppingCartOutlinedIcon} color="primary" />
          </StaggerItem>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StaggerItem sx={{ height: "100%" }}>
            <StatCard label="Total Spending" value={fmt(summary.total)} raw={summary.total} format={fmt} icon={EqualizerOutlinedIcon} color="secondary" />
          </StaggerItem>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StaggerItem sx={{ height: "100%" }}>
            <StatCard label="Highest Shopping" value={fmt(summary.highest)} raw={summary.highest} format={fmt} icon={TrendingUpOutlinedIcon} color="error" />
          </StaggerItem>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StaggerItem sx={{ height: "100%" }}>
            <StatCard label="Lowest Shopping" value={fmt(summary.lowest)} raw={summary.lowest} format={fmt} icon={TrendingDownOutlinedIcon} color="success" />
          </StaggerItem>
        </Grid>
      </Grid>
      </StaggerGroup>

      <Reveal delay={0.15}>
      <Grid container spacing={2}>
        <Grid size={12}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
                Monthly Spending
              </Typography>
              {monthlyData.length === 0 ? (
                <Typography color="text.secondary">No data for this period.</Typography>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="month" fontSize={12} interval={isMobile ? "preserveStartEnd" : 0} />
                    <YAxis fontSize={12} width={70} tickFormatter={(v) => formatCurrency(v, currency)} />
                    <Tooltip formatter={(v: unknown) => formatCurrency(Number(v) || 0, currency)} />
                    <Bar dataKey="amount" fill={theme.palette.primary.main} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card variant="outlined" sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
                Spending by Category
              </Typography>
              {categoryData.length === 0 ? (
                <Typography color="text.secondary">No data for this period.</Typography>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                      {categoryData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: unknown) => formatCurrency(Number(v) || 0, currency)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card variant="outlined" sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
                Spending by Store
              </Typography>
              {storeData.length === 0 ? (
                <Typography color="text.secondary">No data for this period.</Typography>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={storeData} layout="vertical" margin={{ left: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis type="number" fontSize={12} tickFormatter={(v) => formatCurrency(v, currency)} />
                    <YAxis type="category" dataKey="store" fontSize={12} width={100} />
                    <Tooltip formatter={(v: unknown) => formatCurrency(Number(v) || 0, currency)} />
                    <Bar dataKey="amount" fill={theme.palette.secondary.main} radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      </Reveal>
    </Box>
  );
}

function parseMonthKey(label: string): number {
  const d = new Date(`01 ${label}`);
  return d.getTime();
}
