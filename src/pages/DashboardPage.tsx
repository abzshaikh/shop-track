import { useMemo, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Typography, Chip, useTheme } from "@mui/material";
import Stack from "../components/common/Stack";
import { motion, useReducedMotion } from "framer-motion";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import HistoryIcon from "@mui/icons-material/HistoryOutlined";
import ChecklistIcon from "@mui/icons-material/ChecklistOutlined";
import Inventory2Icon from "@mui/icons-material/Inventory2Outlined";
import BarChartIcon from "@mui/icons-material/BarChartOutlined";
import SavingsIcon from "@mui/icons-material/SavingsOutlined";
import PaidOutlinedIcon from "@mui/icons-material/PaidOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { alpha } from "@mui/material/styles";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { formatCurrency } from "../lib/currency";
import StatCard from "../components/common/StatCard";
import EmptyState from "../components/common/EmptyState";
import { StatCardsSkeleton, CardListSkeleton } from "../components/common/LoadingState";
import { PageHeader, Reveal, StaggerGroup, StaggerItem, HoverLift, AnimatedNumber } from "../components/common/Motion";
import { format, isThisMonth, isThisYear, parseISO } from "date-fns";

// Shared visual chrome for a bento tile — every tile in the grid below is
// this same surface/border/radius, just with different content and grid
// span, so the dashboard reads as one system instead of mismatched cards.
function Tile({
  children,
  span,
  sx,
}: {
  children: ReactNode;
  span: { col: number; row?: number };
  sx?: object;
}) {
  return (
    <Box
      sx={{
        gridColumn: { xs: "span 1", sm: `span ${Math.min(span.col, 2)}`, md: `span ${span.col}` },
        gridRow: { xs: "span 1", md: span.row ? `span ${span.row}` : "span 1" },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

export default function DashboardPage() {
  const { profile } = useAuth();
  const { trips, currentBudget, loading } = useShoppingData();
  const navigate = useNavigate();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const currency = profile?.currency || "INR";

  const stats = useMemo(() => {
    const totalSpent = trips.reduce((s, t) => s + t.grandTotal, 0);
    const thisMonth = trips.filter((t) => isThisMonth(parseISO(t.shoppingDate))).reduce((s, t) => s + t.grandTotal, 0);
    const thisYear = trips.filter((t) => isThisYear(parseISO(t.shoppingDate))).reduce((s, t) => s + t.grandTotal, 0);
    const count = trips.length;
    const average = count > 0 ? totalSpent / count : 0;
    const last = trips[0]; // trips are ordered newest first
    return { totalSpent, thisMonth, thisYear, count, average, last };
  }, [trips]);

  // Last 6 months' totals, oldest first — powers the hero tile's trend bars.
  // Real data, not decoration: each bar is an actual monthly sum.
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const buckets: { label: string; total: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const total = trips
        .filter((t) => {
          const td = parseISO(t.shoppingDate);
          return td.getFullYear() === d.getFullYear() && td.getMonth() === d.getMonth();
        })
        .reduce((s, t) => s + t.grandTotal, 0);
      buckets.push({ label: format(d, "MMM"), total });
    }
    return buckets;
  }, [trips]);
  const maxTrend = Math.max(1, ...monthlyTrend.map((b) => b.total));

  const recent = trips.slice(0, 5);

  const budgetSpentThisMonth = stats.thisMonth;
  const budgetPct = currentBudget?.amount ? Math.min(100, (budgetSpentThisMonth / currentBudget.amount) * 100) : null;
  const fmt = (v: number) => formatCurrency(v, currency);

  // Ring geometry for the budget tile's circular progress indicator.
  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - (budgetPct ?? 0) / 100);

  // New Shopping and Budget now live as their own tiles in the grid, so the
  // shortcut row below only needs to cover the remaining destinations.
  const quickActions = [
    { label: "Shopping History", icon: HistoryIcon, path: "/history" },
    { label: "Shopping List", icon: ChecklistIcon, path: "/lists" },
    { label: "My Items", icon: Inventory2Icon, path: "/my-items" },
    { label: "Reports", icon: BarChartIcon, path: "/reports" },
  ];

  if (loading) {
    return (
      <Box>
        <Typography variant="h5" fontWeight={800} sx={{ mb: 3 }}>
          Dashboard
        </Typography>
        <StatCardsSkeleton />
        <Box sx={{ mt: 3 }}>
          <CardListSkeleton />
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title={`Welcome back${profile?.firstName ? `, ${profile.firstName}` : ""}`}
        subtitle="Here's an overview of your shopping activity"
      />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          gridAutoRows: "minmax(112px, auto)",
          gridAutoFlow: "dense",
          gap: 2,
          mb: 3,
        }}
      >
        {/* Hero — Total Spent, with a real 6-month trend */}
        <Tile span={{ col: 2, row: 2 }}>
          <Reveal sx={{ height: "100%" }}>
            <Box
              sx={{
                height: "100%",
                boxSizing: "border-box",
                p: { xs: 2.5, sm: 3 },
                borderRadius: "20px",
                border: "1px solid",
                borderColor: "divider",
                bgcolor: "background.paper",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 2,
                minHeight: { xs: "auto", md: 240 },
              }}
            >
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                  Total Spent
                </Typography>
                <Typography variant="h3" fontWeight={800} sx={{ letterSpacing: "-0.02em", mt: 0.5 }}>
                  <AnimatedNumber value={stats.totalSpent} format={fmt} />
                </Typography>
                <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mt: 0.75, color: "primary.main" }}>
                  <TrendingUpOutlinedIcon fontSize="small" />
                  <Typography variant="caption" fontWeight={700}>
                    Across {stats.count} shopping trip{stats.count === 1 ? "" : "s"}
                  </Typography>
                </Stack>
              </Box>
              <Stack direction="row" alignItems="flex-end" spacing={1} sx={{ height: 56 }}>
                {monthlyTrend.map((bucket, i) => {
                  const isLast = i === monthlyTrend.length - 1;
                  const pct = Math.max(6, (bucket.total / maxTrend) * 100);
                  return (
                    // Full-height column: the bar's height is a percentage, which
                    // resolves to 0 unless its parent has a definite height.
                    <Box key={bucket.label} sx={{ flex: 1, height: "100%", display: "flex", alignItems: "flex-end" }}>
                      <Box
                        component={reduceMotion ? "div" : motion.div}
                        initial={reduceMotion ? undefined : { height: 0 }}
                        animate={{ height: `${pct}%` }}
                        transition={{ duration: 0.6, delay: 0.05 * i, ease: [0.16, 1, 0.3, 1] }}
                        sx={{
                          width: "100%",
                          height: reduceMotion ? `${pct}%` : undefined,
                          borderRadius: "4px 4px 0 0",
                          bgcolor: isLast ? "primary.main" : alpha(theme.palette.primary.main, theme.palette.mode === "light" ? 0.28 : 0.32),
                        }}
                      />
                    </Box>
                  );
                })}
              </Stack>
            </Box>
          </Reveal>
        </Tile>

        <Tile span={{ col: 1 }}>
          <StatCard label="This Month" value={fmt(stats.thisMonth)} raw={stats.thisMonth} format={fmt} icon={PaidOutlinedIcon} color="secondary" />
        </Tile>

        <Tile span={{ col: 1 }}>
          <StatCard label="This Year" value={fmt(stats.thisYear)} raw={stats.thisYear} format={fmt} icon={PaidOutlinedIcon} color="info" />
        </Tile>

        {/* Budget — circular progress ring instead of the old linear bar */}
        <Tile span={{ col: 1, row: 2 }}>
          <Reveal sx={{ height: "100%" }} delay={0.05}>
            <HoverLift sx={{ height: "100%" }} onClick={() => navigate("/budget")}>
              <Box
                sx={{
                  height: "100%",
                  minHeight: { xs: "auto", md: 240 },
                  boxSizing: "border-box",
                  p: 2.5,
                  borderRadius: "20px",
                  border: "1px solid",
                  borderColor: "divider",
                  bgcolor: "background.paper",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 1.25,
                  textAlign: "center",
                }}
              >
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, alignSelf: "flex-start" }}>
                  Budget
                </Typography>
                {currentBudget && budgetPct !== null ? (
                  <>
                    <Box sx={{ position: "relative", width: 84, height: 84 }}>
                      <svg width="84" height="84" viewBox="0 0 84 84">
                        <circle cx="42" cy="42" r={ringRadius} fill="none" stroke={theme.palette.divider} strokeWidth={8} />
                        <motion.circle
                          cx="42"
                          cy="42"
                          r={ringRadius}
                          fill="none"
                          stroke={budgetPct >= 100 ? theme.palette.error.main : budgetPct >= 85 ? theme.palette.warning.main : theme.palette.primary.main}
                          strokeWidth={8}
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          initial={reduceMotion ? undefined : { strokeDashoffset: ringCircumference }}
                          animate={{ strokeDashoffset: ringOffset }}
                          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                          transform="rotate(-90 42 42)"
                        />
                      </svg>
                      <Box
                        sx={{
                          position: "absolute",
                          inset: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 15,
                          fontWeight: 800,
                        }}
                      >
                        {budgetPct.toFixed(0)}%
                      </Box>
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      {fmt(budgetSpentThisMonth)} of {fmt(currentBudget.amount)}
                    </Typography>
                  </>
                ) : (
                  <>
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: "12px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        bgcolor: (t) => alpha(t.palette.primary.main, t.palette.mode === "light" ? 0.1 : 0.2),
                        color: "primary.main",
                      }}
                    >
                      <SavingsIcon fontSize="small" />
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      No budget set for this month
                    </Typography>
                  </>
                )}
              </Box>
            </HoverLift>
          </Reveal>
        </Tile>

        <Tile span={{ col: 1 }}>
          <StatCard label="Shopping Trips" value={String(stats.count)} raw={stats.count} format={(v) => String(Math.round(v))} icon={ShoppingCartOutlinedIcon} color="success" />
        </Tile>

        <Tile span={{ col: 1 }}>
          <StatCard label="Average Shopping" value={fmt(stats.average)} raw={stats.average} format={fmt} icon={TrendingUpOutlinedIcon} color="warning" />
        </Tile>

        <Tile span={{ col: 1 }}>
          <StatCard
            label="Last Shopping"
            value={stats.last ? fmt(stats.last.grandTotal) : "—"}
            raw={stats.last ? stats.last.grandTotal : undefined}
            format={stats.last ? fmt : undefined}
            subtext={stats.last ? format(parseISO(stats.last.shoppingDate), "d MMM yyyy") : "No trips yet"}
            icon={ShoppingCartOutlinedIcon}
            color="error"
          />
        </Tile>

        {/* Recent Shopping — wide tile */}
        <Tile span={{ col: 2 }}>
          <Reveal sx={{ height: "100%" }} delay={0.1}>
            <Box
              sx={{
                height: "100%",
                boxSizing: "border-box",
                p: 2.5,
                borderRadius: "20px",
                border: "1px solid",
                borderColor: "divider",
                bgcolor: "background.paper",
                display: "flex",
                flexDirection: "column",
                gap: 0.5,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                <Typography variant="subtitle1" fontWeight={700}>
                  Recent Shopping
                </Typography>
                {trips.length > 0 && (
                  <Button size="small" onClick={() => navigate("/history")}>
                    View All
                  </Button>
                )}
              </Stack>
              {recent.length === 0 ? (
                <EmptyState
                  icon={ShoppingCartOutlinedIcon}
                  title="No shopping trips yet"
                  description="Start your first shopping trip to see it show up here."
                  actionLabel="New Shopping"
                  onAction={() => navigate("/shopping/new")}
                />
              ) : (
                recent.slice(0, 3).map((trip) => (
                  <HoverLift key={trip.id} onClick={() => navigate(`/history/${trip.id}`)}>
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      sx={{
                        py: 1,
                        px: 1,
                        borderRadius: 2,
                        cursor: "pointer",
                        "&:hover": { bgcolor: "action.hover" },
                      }}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                        <Box
                          sx={{
                            width: 34,
                            height: 34,
                            borderRadius: "10px",
                            flexShrink: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            bgcolor: (t) => alpha(t.palette.primary.main, t.palette.mode === "light" ? 0.1 : 0.2),
                            color: "primary.main",
                            fontWeight: 700,
                            fontSize: "0.8rem",
                          }}
                        >
                          {trip.storeName?.[0]?.toUpperCase() || "?"}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography fontWeight={600} noWrap variant="body2">
                              {trip.storeName}
                            </Typography>
                            <Chip size="small" label={`${trip.items.length} items`} variant="outlined" />
                          </Stack>
                          <Typography variant="caption" color="text.secondary" noWrap>
                            {format(parseISO(trip.shoppingDate), "d MMM yyyy")} · {trip.title}
                          </Typography>
                        </Box>
                      </Stack>
                      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0, ml: 1 }}>
                        <Typography fontWeight={700} variant="body2">
                          {formatCurrency(trip.grandTotal, currency)}
                        </Typography>
                        <ChevronRightIcon fontSize="small" sx={{ color: "text.secondary" }} />
                      </Stack>
                    </Stack>
                  </HoverLift>
                ))
              )}
            </Box>
          </Reveal>
        </Tile>

        {/* New Shopping — filled CTA tile */}
        <Tile span={{ col: 1 }}>
          <Reveal sx={{ height: "100%" }} delay={0.15}>
            <HoverLift sx={{ height: "100%" }} onClick={() => navigate("/shopping/new")}>
              <Box
                sx={{
                  height: "100%",
                  minHeight: 112,
                  boxSizing: "border-box",
                  p: 2.5,
                  borderRadius: "20px",
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 1,
                  textAlign: "center",
                }}
              >
                <AddCircleIcon fontSize="large" />
                <Typography fontWeight={700}>New Shopping</Typography>
              </Box>
            </HoverLift>
          </Reveal>
        </Tile>
      </Box>

      <StaggerGroup>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" },
            gap: 2,
          }}
        >
          {quickActions.map((action) => (
            <StaggerItem key={action.path} sx={{ height: "100%" }}>
              <HoverLift sx={{ height: "100%" }} onClick={() => navigate(action.path)}>
                <Box
                  sx={{
                    height: "100%",
                    boxSizing: "border-box",
                    borderRadius: "16px",
                    border: "1px solid",
                    borderColor: "divider",
                    bgcolor: "background.paper",
                    cursor: "pointer",
                    textAlign: "center",
                    py: 2.25,
                    "&:hover": { borderColor: "primary.main" },
                  }}
                >
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      mx: "auto",
                      mb: 1,
                      borderRadius: "10px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: (t) => alpha(t.palette.primary.main, t.palette.mode === "light" ? 0.1 : 0.2),
                      color: "primary.main",
                    }}
                  >
                    <action.icon fontSize="small" />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {action.label}
                  </Typography>
                </Box>
              </HoverLift>
            </StaggerItem>
          ))}
        </Box>
      </StaggerGroup>
    </Box>
  );
}
