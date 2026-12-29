import { useMemo, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Box, Button, Card, Chip, Link, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, TextField } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import TuneIcon from "@mui/icons-material/Tune";
import { format, parseISO } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import { TABULAR } from "../contexts/ThemeModeContext";
import { formatCurrency } from "../lib/currency";
import { DATE_RANGE_OPTIONS, dateRangeLabel, isWithinRange, resolveDateRange } from "../lib/dateRanges";
import type { DateRangePreset } from "../types";
import EmptyState from "../components/common/EmptyState";
import IconAction from "../components/common/IconAction";
import PageHeader from "../components/common/PageHeader";
import Pager, { usePages } from "../components/common/Pager";
import SearchField from "../components/common/SearchField";
import TripRow from "../components/common/TripRow";
import { RowsSkeleton } from "../components/common/LoadingState";

type SortOption = "newest" | "oldest" | "highest" | "lowest";

export default function ShoppingHistoryPage() {
  const { profile } = useAuth();
  const { trips, categories, loading } = useShoppingData();
  const { showError } = useToast();
  const navigate = useNavigate();
  const currency = profile?.currency || "INR";
  const fmt = (v: number) => formatCurrency(v, currency);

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

  const storeOptions = useMemo(() => Array.from(new Set(trips.map((t) => t.storeName).filter(Boolean))).sort((a, b) => a.localeCompare(b)), [trips]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const range = resolveDateRange(datePreset, { start: customStart, end: customEnd });
    const list = trips.filter((trip) => {
      if (store !== "all" && trip.storeName !== store) return false;
      if (category !== "all" && !trip.items.some((it) => it.category === category)) return false;
      if (!isWithinRange(trip.shoppingDate, range)) return false;
      if (minAmount && trip.grandTotal < Number(minAmount)) return false;
      if (maxAmount && trip.grandTotal > Number(maxAmount)) return false;
      if (q) {
        const haystack = [trip.title, trip.storeName, trip.notes || "", ...trip.items.map((it) => `${it.itemName} ${it.category}`)].join(" ").toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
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
  }, [trips, search, store, category, datePreset, customStart, customEnd, minAmount, maxAmount, sort]);

  const { visible, ...pager } = usePages(filtered);

  const clearDates = () => {
    setDatePreset("all");
    setCustomStart("");
    setCustomEnd("");
  };
  const clearFilters = () => {
    setSearch("");
    setStore("all");
    setCategory("all");
    clearDates();
    setMinAmount("");
    setMaxAmount("");
    setSort("newest");
  };

  const active = [
    store !== "all" && { label: `Shop: ${store}`, clear: () => setStore("all") },
    category !== "all" && { label: `Category: ${category}`, clear: () => setCategory("all") },
    datePreset !== "all" && { label: `Date: ${dateRangeLabel(datePreset, customStart, customEnd)}`, clear: clearDates },
    minAmount && { label: `At least ${fmt(Number(minAmount))}`, clear: () => setMinAmount("") },
    maxAmount && { label: `At most ${fmt(Number(maxAmount))}`, clear: () => setMaxAmount("") },
  ].filter((f): f is { label: string; clear: () => void } => !!f);

  const exportCsv = async () => {
    try {
      const { exportHistoryToCsv } = await import("../lib/exportBill");
      exportHistoryToCsv(filtered);
    } catch (e) {
      showError(e, "We couldn't create that file. Check your connection and try again.");
    }
  };

  const addTrip = (inHeader = false) => (
    <Button component={RouterLink} to="/shopping/new" variant="contained" startIcon={<AddIcon />} sx={inHeader ? { display: { xs: "none", sm: "inline-flex" } } : undefined}>
      Add trip
    </Button>
  );

  return (
    <>
      <PageHeader title="Shopping history" description="Every trip you've logged. Open one to see its bill." action={addTrip(true)} />

      <Card>
        <Box sx={{ p: 2, display: "flex", alignItems: "flex-end", gap: 1 }}>
          <Box sx={{ flex: 1, maxWidth: 480, minWidth: 0 }}>
            <SearchField label="Search history" placeholder="Shop, item, trip name or note" value={search} onChange={setSearch} />
          </Box>
          <Box sx={{ flex: { sm: 1 } }} />
          <IconAction
            label={showFilters ? "Hide filters" : "Show filters"}
            icon={TuneIcon}
            expanded={showFilters}
            onClick={() => setShowFilters((s) => !s)}
            sx={{ height: 48, width: 48, border: 1, borderColor: "borderStrong", ...(showFilters || active.length ? { bgcolor: "action.selected", color: "primary.main" } : {}) }}
          />
          <IconAction label="Export CSV" tooltip="Export these trips as CSV" icon={FileDownloadOutlinedIcon} onClick={exportCsv} sx={{ height: 48, width: 48, border: 1, borderColor: "borderStrong" }} />
        </Box>

        {showFilters && (
          <Box
            role="group"
            aria-label="Filters"
            sx={{ px: 2, pb: 2, display: "grid", gap: 2, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))" } }}
          >
            <TextField label="Shop" select fullWidth value={store} onChange={(e) => setStore(e.target.value)}>
              <MenuItem value="all">All shops</MenuItem>
              {storeOptions.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
            <TextField label="Category" select fullWidth value={category} onChange={(e) => setCategory(e.target.value)}>
              <MenuItem value="all">All categories</MenuItem>
              {categories.map((c) => (
                <MenuItem key={c.id} value={c.name}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField label="Date range" select fullWidth value={datePreset} onChange={(e) => setDatePreset(e.target.value as DateRangePreset)}>
              {DATE_RANGE_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </TextField>
            {datePreset === "custom" && (
              <>
                <TextField label="From" type="date" fullWidth value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
                <TextField label="To" type="date" fullWidth value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
              </>
            )}
            <TextField label="Lowest total" type="number" fullWidth value={minAmount} onChange={(e) => setMinAmount(e.target.value)} slotProps={{ htmlInput: { min: 0, inputMode: "decimal" } }} />
            <TextField label="Highest total" type="number" fullWidth value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} slotProps={{ htmlInput: { min: 0, inputMode: "decimal" } }} />
            <TextField label="Sort by" select fullWidth value={sort} onChange={(e) => setSort(e.target.value as SortOption)}>
              <MenuItem value="newest">Newest first</MenuItem>
              <MenuItem value="oldest">Oldest first</MenuItem>
              <MenuItem value="highest">Highest total</MenuItem>
              <MenuItem value="lowest">Lowest total</MenuItem>
            </TextField>
          </Box>
        )}

        {active.length > 0 && (
          <Box sx={{ px: 2, pb: 2, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
            {active.map((f) => (
              <Chip key={f.label} variant="outlined" label={f.label} onDelete={f.clear} />
            ))}
            <Button size="small" onClick={clearFilters}>
              Clear all filters
            </Button>
          </Box>
        )}

        {loading ? (
          <Box sx={{ borderTop: 1, borderColor: "divider" }}>
            <RowsSkeleton />
          </Box>
        ) : filtered.length === 0 ? (
          <Box sx={{ borderTop: 1, borderColor: "divider" }}>
            {trips.length === 0 ? (
              <EmptyState title="No trips yet" description="Add your first trip and it will be listed here, ready to search, repeat or export." action={addTrip()} />
            ) : (
              <EmptyState
                title="No trips match"
                description="Try a broader search, or clear the filters to see everything."
                action={
                  <Button variant="contained" onClick={clearFilters}>
                    Clear all filters
                  </Button>
                }
              />
            )}
          </Box>
        ) : (
          <>
            <Box sx={{ display: { sm: "none" } }}>
              {visible.map((trip) => (
                <TripRow key={trip.id} trip={trip} currency={currency} />
              ))}
            </Box>
            <TableContainer sx={{ display: { xs: "none", sm: "block" }, borderTop: 1, borderColor: "divider" }}>
              <Table aria-label="Trips">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ pl: 3 }} sortDirection={sort === "newest" ? "desc" : sort === "oldest" ? "asc" : false}>
                      <TableSortLabel active={sort === "newest" || sort === "oldest"} direction={sort === "oldest" ? "asc" : "desc"} onClick={() => setSort(sort === "newest" ? "oldest" : "newest")}>
                        Date
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>Shop</TableCell>
                    <TableCell>Trip</TableCell>
                    <TableCell align="right">Items</TableCell>
                    <TableCell align="right" sortDirection={sort === "highest" ? "desc" : sort === "lowest" ? "asc" : false}>
                      <TableSortLabel active={sort === "highest" || sort === "lowest"} direction={sort === "lowest" ? "asc" : "desc"} onClick={() => setSort(sort === "highest" ? "lowest" : "highest")}>
                        Total
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ width: 24 }}><span className="visually-hidden">Open</span></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visible.map((trip) => (
                    <TableRow key={trip.id} hover sx={{ cursor: "pointer", height: 56 }} onClick={() => navigate(`/history/${trip.id}`)}>
                      <TableCell sx={{ pl: 3, whiteSpace: "nowrap", ...TABULAR }}>{format(parseISO(trip.shoppingDate), "d MMM yyyy")}</TableCell>
                      <TableCell>
                        <Link underline="hover" component={RouterLink} to={`/history/${trip.id}`} onClick={(e: React.MouseEvent) => e.stopPropagation()} sx={{ py: 1.25 }}>
                          {trip.storeName}
                        </Link>
                      </TableCell>
                      <TableCell>{trip.title}</TableCell>
                      <TableCell align="right" sx={TABULAR}>{trip.items.length}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 500, whiteSpace: "nowrap", ...TABULAR }}>{fmt(trip.grandTotal)}</TableCell>
                      <TableCell sx={{ pl: 0, pr: 2 }}>
                        <ChevronRightIcon sx={{ fontSize: 20, color: "text.secondary", display: "block" }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
        {!loading && <Pager {...pager} noun="trips" />}
      </Card>
    </>
  );
}
