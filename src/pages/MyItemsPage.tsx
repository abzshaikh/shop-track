import { useMemo, useState, type FormEvent } from "react";
import { Box, Button, Card, InputAdornment, Link, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { format, parseISO } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import { TABULAR } from "../contexts/ThemeModeContext";
import * as savedItemsService from "../services/savedItemsService";
import { CURRENCIES, UNITS, type SavedItem, type Unit } from "../types";
import { formatCurrency } from "../lib/currency";
import BusyButton from "../components/common/BusyButton";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import IconAction from "../components/common/IconAction";
import PageHeader from "../components/common/PageHeader";
import Pager, { usePages } from "../components/common/Pager";
import SearchField from "../components/common/SearchField";
import SlideOver from "../components/common/SlideOver";
import StatStrip from "../components/common/StatStrip";
import { RowsSkeleton } from "../components/common/LoadingState";

const emptyForm = { name: "", category: "", defaultUnit: "Piece" as Unit, lastPrice: "" };

function priceStats(item: SavedItem) {
  const prices = item.priceHistory.map((p) => p.price);
  if (prices.length === 0) return null;
  const sorted = [...item.priceHistory].sort((a, b) => b.date.localeCompare(a.date));
  return {
    current: sorted[0]?.price ?? item.lastPrice,
    previous: sorted[1]?.price,
    lowest: Math.min(...prices),
    highest: Math.max(...prices),
    average: prices.reduce((s, p) => s + p, 0) / prices.length,
  };
}

export default function MyItemsPage() {
  const { user, profile } = useAuth();
  const { savedItems, categories, loading, refreshSavedItems } = useShoppingData();
  const { showToast, showError } = useToast();
  const currency = profile?.currency || "INR";
  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? currency;
  const fmt = (v: number) => formatCurrency(v, currency);

  const [form, setForm] = useState(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [historyItem, setHistoryItem] = useState<SavedItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SavedItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedItems.filter((i) => i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q));
  }, [savedItems, search]);
  const { visible, ...pager } = usePages(filtered);

  const categoryNames = useMemo(() => Array.from(new Set([...categories.map((c) => c.name), "Other"])), [categories]);
  const category = form.category || "Other";

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setNameError("Enter the item's name.");
      return;
    }
    if (savedItems.some((i) => i.name.toLowerCase() === name.toLowerCase())) {
      setNameError("This item is already saved. Search for it in the list to see its prices.");
      return;
    }
    if (!user || saving) return;
    setSaving(true);
    try {
      await savedItemsService.createSavedItem(user.uid, { name, category, defaultUnit: form.defaultUnit, lastPrice: Math.max(0, Number(form.lastPrice) || 0) });
      await refreshSavedItems();
      setForm(emptyForm);
      setFormOpen(false);
      showToast("Item saved");
    } catch (err) {
      showError(err, "We couldn't save this item. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !pendingDelete) return;
    setDeleting(true);
    try {
      await savedItemsService.deleteSavedItem(user.uid, pendingDelete.id);
      await refreshSavedItems();
      showToast("Item removed");
    } catch (e) {
      showError(e, "We couldn't remove this item, so it's still here. Check your connection and try again.");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const openForm = () => {
    setNameError(null);
    setFormOpen(true);
  };
  const saveButton = (
    <Button variant="contained" startIcon={<AddIcon />} onClick={openForm}>
      Save item
    </Button>
  );
  const stats = historyItem ? priceStats(historyItem) : null;

  return (
    <>
      <PageHeader title="My items" description="Things you buy often and what you last paid. New items are saved here when you add a trip." action={saveButton} />

      <Card>
        <Box sx={{ p: 2, maxWidth: 480 }}>
          <SearchField label="Search items" placeholder="Item or category" value={search} onChange={setSearch} />
        </Box>
        {loading ? (
          <Box sx={{ borderTop: 1, borderColor: "divider" }}>
            <RowsSkeleton />
          </Box>
        ) : filtered.length === 0 ? (
          <Box sx={{ borderTop: 1, borderColor: "divider" }}>
            {savedItems.length === 0 ? (
              <EmptyState title="No saved items yet" description="Save something you buy often to follow its price from trip to trip." action={saveButton} />
            ) : (
              <EmptyState title="No items match" description="Try another word, or clear the search to see everything." action={<Button variant="contained" onClick={() => setSearch("")}>Clear search</Button>} />
            )}
          </Box>
        ) : (
          <TableContainer sx={{ borderTop: 1, borderColor: "divider" }}>
            <Table aria-label="Saved items">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ pl: { xs: 2, sm: 3 } }}>Item</TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Category</TableCell>
                  <TableCell align="right">Last price</TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Change</TableCell>
                  <TableCell><span className="visually-hidden">Actions</span></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((item) => {
                  const s = priceStats(item);
                  const change = s?.previous !== undefined ? s.current - s.previous : 0;
                  return (
                    <TableRow key={item.id} sx={{ height: 60 }}>
                      <TableCell sx={{ pl: { xs: 2, sm: 3 }, py: 0.5, overflowWrap: "break-word" }}>
                        {s ? (
                          <Link underline="hover" component="button" type="button" onClick={() => setHistoryItem(item)} aria-label={`View price history for ${item.name}`} sx={{ textAlign: "left", minHeight: 44, minWidth: 44, fontSize: "1rem" }}>
                            {item.name}
                          </Link>
                        ) : (
                          item.name
                        )}
                        <Typography variant="body2" color="text.secondary" sx={{ display: { sm: "none" }, mt: -0.5, pb: 0.5 }}>
                          {item.category}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>{item.category}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap", ...TABULAR }}>
                        <Typography component="span" sx={{ fontWeight: 500 }}>{fmt(item.lastPrice)}</Typography>
                        <Typography variant="body2" color="text.secondary">per {item.defaultUnit.toLowerCase()}</Typography>
                      </TableCell>
                      <TableCell sx={{ display: { xs: "none", sm: "table-cell" }, whiteSpace: "nowrap", color: change > 0 ? "error.main" : change < 0 ? "success.main" : "text.secondary", ...TABULAR }}>
                        {change > 0 ? `Up ${fmt(change)}` : change < 0 ? `Down ${fmt(-change)}` : "No change"}
                      </TableCell>
                      <TableCell align="right" sx={{ py: 0.5, pl: 0, pr: 1 }}>
                        <IconAction label={`Remove ${item.name}`} tooltip="Remove item" icon={DeleteOutlineIcon} danger onClick={() => setPendingDelete(item)} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {!loading && <Pager {...pager} noun="items" />}
      </Card>

      <SlideOver
        open={formOpen}
        title="Save item"
        onClose={() => setFormOpen(false)}
        onSubmit={handleAdd}
        footer={
          <>
            <Button onClick={() => setFormOpen(false)}>Cancel</Button>
            <BusyButton type="submit" busy={saving} busyLabel="Saving…">
              Save item
            </BusyButton>
          </>
        }
      >
        <Box sx={{ display: "grid", gap: 2 }}>
          <TextField
            autoFocus
            label="Item"
            required
            fullWidth
            placeholder="e.g. Olive oil"
            value={form.name}
            onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setNameError(null); }}
            onFocus={() => setNameError(null)}
            error={!!nameError}
            helperText={nameError}
          />
          <TextField label="Category" select fullWidth value={category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
            {categoryNames.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Usual unit" select fullWidth value={form.defaultUnit} onChange={(e) => setForm((f) => ({ ...f, defaultUnit: e.target.value as Unit }))}>
            {UNITS.map((u) => (
              <MenuItem key={u} value={u}>
                {u}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Last price (optional)"
            type="number"
            fullWidth
            placeholder="0.00"
            value={form.lastPrice}
            onChange={(e) => setForm((f) => ({ ...f, lastPrice: e.target.value }))}
            slotProps={{ htmlInput: { min: 0, step: "any", inputMode: "decimal" }, input: { startAdornment: <InputAdornment position="start">{symbol}</InputAdornment> } }}
          />
        </Box>
      </SlideOver>

      <SlideOver open={!!historyItem} title={historyItem?.name ?? ""} description="Price history" onClose={() => setHistoryItem(null)} width={560}>
        {historyItem && stats && (
          <Box sx={{ display: "grid", gap: 3 }}>
            <StatStrip
              stats={[
                { label: "Now", value: fmt(stats.current) },
                { label: "Before", value: stats.previous !== undefined ? fmt(stats.previous) : "None yet" },
                { label: "Average", value: fmt(stats.average) },
                { label: "Lowest", value: fmt(stats.lowest) },
                { label: "Highest", value: fmt(stats.highest) },
              ]}
            />
            <Card>
              <TableContainer>
                <Table aria-label={`Prices paid for ${historyItem.name}`}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Shop</TableCell>
                      <TableCell align="right">Price</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {[...historyItem.priceHistory]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((p, idx) => (
                        <TableRow key={idx}>
                          <TableCell sx={{ whiteSpace: "nowrap", ...TABULAR }}>{format(parseISO(p.date), "d MMM yyyy")}</TableCell>
                          <TableCell sx={{ color: p.store ? undefined : "text.secondary", overflowWrap: "anywhere" }}>{p.store || "Not recorded"}</TableCell>
                          <TableCell align="right" sx={{ whiteSpace: "nowrap", ...TABULAR }}>{fmt(p.price)}</TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Card>
          </Box>
        )}
      </SlideOver>

      <ConfirmDialog
        open={!!pendingDelete}
        title={`Remove "${pendingDelete?.name ?? ""}"?`}
        message="Its price history goes with it, and that can't be undone. Trips you already saved are not affected."
        confirmLabel="Remove item"
        busyLabel="Removing…"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
