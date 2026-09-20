import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Card, CardContent, Chip, Grid, IconButton, InputAdornment, MenuItem, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, useMediaQuery, useTheme } from "@mui/material";
import Stack from "../components/common/Stack";
import SearchIcon from "@mui/icons-material/Search";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import FilterListIcon from "@mui/icons-material/FilterList";
import { format, parseISO } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { formatCurrency } from "../lib/currency";
import { resolveDateRange, isWithinRange } from "../lib/dateRanges";
import type { DateRangePreset } from "../types";
import EmptyState from "../components/common/EmptyState";
import { CardListSkeleton } from "../components/common/LoadingState";
import { PageHeader, Reveal, HoverLift } from "../components/common/Motion";

type SortOption = "newest" | "oldest" | "highest" | "lowest";

export default function ShoppingHistoryPage() {
  const { profile } = useAuth();
  const { trips, categories, loading } = useShoppingData();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const currency = profile?.currency || "INR";

  const [search, setSearch] = useState("");
  const [store, setStore] = useState("all");
  const [category, setCategory] = useState("all");
  const [datePreset, setDatePreset] = useState<DateRangePreset>("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [showFilters, setShowFilters] = useState(false);

  const storeOptions = useMemo(() => Array.from(new Set(trips.map((t) => t.storeName).filter(Boolean))), [trips]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const range = resolveDateRange(datePreset, { start: customStart, end: customEnd });
    let list = trips.filter((trip) => {
      if (store !== "all" && trip.storeName !== store) return false;
      if (category !== "all" && !trip.items.some((it) => it.category === category)) return false;
      if (!isWithinRange(trip.shoppingDate, range)) return false;
      if (minAmount && trip.grandTotal < Number(minAmount)) return false;
      if (maxAmount && trip.grandTotal > Number(maxAmount)) return false;
      if (q) {
        const haystack = [
          trip.title,
          trip.storeName,
          trip.notes || "",
          ...trip.items.map((it) => `${it.itemName} ${it.category}`),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      switch (sort) {
        case "oldest":
          return a.shoppingDate.localeCompare(b.shoppingDate);
        case "highest":
          return b.grandTotal - a.grandTotal;
        case "lowest":
          return a.grandTotal - b.grandTotal;
        case "newest":
        default:
          return b.shoppingDate.localeCompare(a.shoppingDate);
      }
    });
    return list;
  }, [trips, search, store, category, datePreset, customStart, customEnd, minAmount, maxAmount, sort]);

  const clearFilters = () => {
    setSearch("");
    setStore("all");
    setCategory("all");
    setDatePreset("all");
    setCustomStart("");
    setCustomEnd("");
    setMinAmount("");
    setMaxAmount("");
    setSort("newest");
  };

  return (
    <Box>
      <PageHeader
        title="Shopping History"
        subtitle="Every trip you've logged, searchable and filterable."
        action={
          <Button variant="contained" startIcon={<AddCircleIcon />} onClick={() => navigate("/shopping/new")} fullWidth>
            New Shopping
          </Button>
        }
      />

      <Reveal delay={0.05}>
      <Card variant="outlined" sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <TextField
              placeholder="Search item, store, title, notes…"
              fullWidth
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
            />
            <Button
              variant={showFilters ? "contained" : "outlined"}
              startIcon={<FilterListIcon />}
              onClick={() => setShowFilters((s) => !s)}
              sx={{ flexShrink: 0 }}
            >
              Filters
            </Button>
          </Stack>

          {showFilters && (
            <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Store" select fullWidth size="small" value={store} onChange={(e) => setStore(e.target.value)}>
                  <MenuItem value="all">All stores</MenuItem>
                  {storeOptions.map((s) => (
                    <MenuItem key={s} value={s}>
                      {s}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Category" select fullWidth size="small" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <MenuItem value="all">All categories</MenuItem>
                  {categories.map((c) => (
                    <MenuItem key={c.id} value={c.name}>
                      {c.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Date range" select fullWidth size="small" value={datePreset} onChange={(e) => setDatePreset(e.target.value as DateRangePreset)}>
                  <MenuItem value="all">All time</MenuItem>
                  <MenuItem value="today">Today</MenuItem>
                  <MenuItem value="thisWeek">This week</MenuItem>
                  <MenuItem value="thisMonth">This month</MenuItem>
                  <MenuItem value="lastMonth">Last month</MenuItem>
                  <MenuItem value="thisYear">This year</MenuItem>
                  <MenuItem value="custom">Custom range</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Sort by" select fullWidth size="small" value={sort} onChange={(e) => setSort(e.target.value as SortOption)}>
                  <MenuItem value="newest">Newest first</MenuItem>
                  <MenuItem value="oldest">Oldest first</MenuItem>
                  <MenuItem value="highest">Highest amount</MenuItem>
                  <MenuItem value="lowest">Lowest amount</MenuItem>
                </TextField>
              </Grid>
              {datePreset === "custom" && (
                <>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <TextField label="From" type="date" fullWidth size="small" value={customStart} onChange={(e) => setCustomStart(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <TextField label="To" type="date" fullWidth size="small" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
                  </Grid>
                </>
              )}
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Min amount" type="number" fullWidth size="small" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Max amount" type="number" fullWidth size="small" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} />
              </Grid>
              <Grid size={12}>
                <Button size="small" onClick={clearFilters}>
                  Clear all filters
                </Button>
              </Grid>
            </Grid>
          )}
        </CardContent>
      </Card>
      </Reveal>

      <Reveal delay={0.1}>
      {loading ? (
        <CardListSkeleton count={5} />
      ) : filtered.length === 0 ? (
        <Card variant="outlined">
          <EmptyState
            icon={ShoppingCartOutlinedIcon}
            title={trips.length === 0 ? "No shopping trips yet" : "No trips match your filters"}
            description={trips.length === 0 ? "Start your first shopping trip to build your history." : "Try adjusting or clearing your filters."}
            actionLabel={trips.length === 0 ? "New Shopping" : undefined}
            onAction={trips.length === 0 ? () => navigate("/shopping/new") : undefined}
          />
        </Card>
      ) : isMobile ? (
        <Stack spacing={1.5}>
          {filtered.map((trip) => (
            <HoverLift key={trip.id} onClick={() => navigate(`/history/${trip.id}`)}>
              <Paper variant="outlined" sx={{ p: 2, cursor: "pointer" }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography fontWeight={600}>{trip.storeName}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {format(parseISO(trip.shoppingDate), "d MMM yyyy")} · {trip.title}
                    </Typography>
                    <Chip size="small" label={`${trip.items.length} items`} sx={{ mt: 0.5 }} />
                  </Box>
                  <Typography fontWeight={700}>{formatCurrency(trip.grandTotal, currency)}</Typography>
                </Stack>
              </Paper>
            </HoverLift>
          ))}
        </Stack>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Store</TableCell>
                <TableCell>Title</TableCell>
                <TableCell align="right">Items</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((trip) => (
                <TableRow key={trip.id} hover sx={{ cursor: "pointer" }} onClick={() => navigate(`/history/${trip.id}`)}>
                  <TableCell>{format(parseISO(trip.shoppingDate), "d MMM yyyy")}</TableCell>
                  <TableCell>{trip.storeName}</TableCell>
                  <TableCell>{trip.title}</TableCell>
                  <TableCell align="right">{trip.items.length}</TableCell>
                  <TableCell align="right">
                    <Typography fontWeight={700}>{formatCurrency(trip.grandTotal, currency)}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); navigate(`/history/${trip.id}`); }}>
                      <VisibilityOutlinedIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      </Reveal>

      {!loading && filtered.length > 0 && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
          Showing {filtered.length} of {trips.length} shopping trips
        </Typography>
      )}
    </Box>
  );
}
