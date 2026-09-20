import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Alert, Autocomplete, Box, Button, Card, CardContent, Chip, Divider, Grid, IconButton, InputAdornment, MenuItem, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, useMediaQuery, useTheme } from "@mui/material";
import Stack from "../components/common/Stack";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SaveIcon from "@mui/icons-material/Save";
import DocumentScannerIcon from "@mui/icons-material/DocumentScanner";
import { v4 as uuid } from "uuid";
import { alpha } from "@mui/material/styles";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import { getFriendlyErrorMessage } from "../lib/errors";
import { calcItemTotal, computeTripTotals } from "../lib/calculations";
import { formatCurrency } from "../lib/currency";
import { UNITS, type DiscountType, type ShoppingItem, type Unit } from "../types";
import * as tripsService from "../services/tripsService";
import * as categoriesService from "../services/categoriesService";
import * as savedItemsService from "../services/savedItemsService";
import { FullPageLoader } from "../components/common/LoadingState";
import ScanBillDialog, { type ScanBillResult } from "../components/ScanBillDialog";
import { PageHeader, Reveal } from "../components/common/Motion";

const MotionTableRow = motion.create(TableRow);
const MotionPaper = motion.create(Paper);
const ROW_TRANSITION = { duration: 0.25, ease: [0.16, 1, 0.3, 1] as const };

interface DraftItem {
  id: string;
  itemName: string;
  category: string;
  quantity: string;
  unit: Unit | string;
  unitPrice: string;
  notes: string;
}

function uniqueSorted(values: string[]): string[] {
  const cleaned = values.map((v) => v.trim()).filter(Boolean);
  return Array.from(new Set(cleaned)).sort((a, b) => a.localeCompare(b));
}

const emptyDraft = (defaultCategory: string): DraftItem => ({
  id: "",
  itemName: "",
  category: defaultCategory,
  quantity: "1",
  unit: "Piece",
  unitPrice: "",
  notes: "",
});

export default function ShoppingCartPage({ duplicate = false }: { duplicate?: boolean }) {
  const { user, profile } = useAuth();
  const { trips, categories, savedItems, refreshTrips, refreshCategories, refreshSavedItems } = useShoppingData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { tripId } = useParams();
  const location = useLocation();
  const prefill = (location.state as { prefillItems?: Array<Pick<ShoppingItem, "itemName" | "category" | "quantity" | "unit" | "unitPrice">>; prefillTitle?: string } | null) || null;
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const isEdit = !!tripId && !duplicate;
  const currency = profile?.currency || "INR";

  const [loadingTrip, setLoadingTrip] = useState(!!tripId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [storeName, setStoreName] = useState("");
  const [title, setTitle] = useState(() => (!tripId && prefill?.prefillTitle) || "");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<ShoppingItem[]>(() =>
    !tripId && prefill?.prefillItems
      ? prefill.prefillItems.map((it) => ({
          id: uuid(),
          itemName: it.itemName,
          category: it.category,
          quantity: it.quantity,
          unit: it.unit as Unit,
          unitPrice: it.unitPrice,
          total: calcItemTotal(it.quantity, it.unitPrice),
        }))
      : []
  );
  const [discountType, setDiscountType] = useState<DiscountType>("fixed");
  const [discountValue, setDiscountValue] = useState("0");
  const [taxPercentage, setTaxPercentage] = useState(String(profile?.defaultTaxPercentage ?? 0));
  const [otherCharges, setOtherCharges] = useState("0");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);

  const [draft, setDraft] = useState<DraftItem>(emptyDraft(categories[0]?.name || "Groceries"));

  const categoryOptions = useMemo(() => categories.map((c) => c.name), [categories]);

  // Plain name suggestions, drawn straight from your shopping history — no
  // side effects when you pick one (category/unit/price are never touched).
  const storeOptions = useMemo(() => uniqueSorted(trips.map((t) => t.storeName)), [trips]);
  const titleOptions = useMemo(() => uniqueSorted(trips.map((t) => t.title)), [trips]);
  const itemNameOptions = useMemo(() => {
    const fromTrips = trips.flatMap((t) => t.items.map((it) => it.itemName));
    const fromSaved = savedItems.map((s) => s.name);
    return uniqueSorted([...fromTrips, ...fromSaved]);
  }, [trips, savedItems]);

  // Load an existing trip for edit/duplicate.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!tripId || !user) return;
      setLoadingTrip(true);
      try {
        const existing = trips.find((t) => t.id === tripId) || (await tripsService.getTrip(user.uid, tripId));
        if (!existing) {
          setError("Shopping trip not found.");
          return;
        }
        if (cancelled) return;
        setDate(duplicate ? new Date().toISOString().slice(0, 10) : existing.shoppingDate);
        setStoreName(existing.storeName);
        setTitle(duplicate ? `${existing.title} (Copy)` : existing.title);
        setNotes(existing.notes || "");
        setItems(existing.items.map((it) => ({ ...it, id: duplicate ? uuid() : it.id })));
        setDiscountType(existing.discountType);
        setDiscountValue(String(existing.discountValue));
        setTaxPercentage(String(existing.taxPercentage));
        setOtherCharges(String(existing.otherCharges));
      } catch (e) {
        setError(getFriendlyErrorMessage(e, "Unable to load shopping trip."));
      } finally {
        if (!cancelled) setLoadingTrip(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, duplicate, user]);

  const totals = useMemo(
    () => computeTripTotals(items, discountType, Number(discountValue) || 0, Number(taxPercentage) || 0, Number(otherCharges) || 0),
    [items, discountType, discountValue, taxPercentage, otherCharges]
  );

  const subtotalForDiscountWarning = totals.subtotal;
  const discountExceedsSubtotal =
    discountType === "fixed" && Number(discountValue) > subtotalForDiscountWarning && subtotalForDiscountWarning > 0;

  const draftValid = draft.itemName.trim().length > 0 && Number(draft.quantity) > 0 && Number(draft.unitPrice) >= 0;

  const handleAddOrUpdateItem = () => {
    if (!draftValid) return;
    const quantity = Number(draft.quantity);
    const unitPrice = Number(draft.unitPrice);
    const total = calcItemTotal(quantity, unitPrice);
    const newItem: ShoppingItem = {
      id: editingItemId || uuid(),
      itemName: draft.itemName.trim(),
      category: draft.category || "Other",
      quantity,
      unit: (draft.unit as Unit) || "Piece",
      unitPrice,
      total,
      notes: draft.notes.trim() || undefined,
    };
    if (editingItemId) {
      setItems((prev) => prev.map((it) => (it.id === editingItemId ? newItem : it)));
      setEditingItemId(null);
    } else {
      setItems((prev) => [...prev, newItem]);
    }
    setDraft(emptyDraft(draft.category));
  };

  const handleEditItem = (item: ShoppingItem) => {
    setEditingItemId(item.id);
    setDraft({
      id: item.id,
      itemName: item.itemName,
      category: item.category,
      quantity: String(item.quantity),
      unit: item.unit,
      unitPrice: String(item.unitPrice),
      notes: item.notes || "",
    });
  };

  const handleCancelEditItem = () => {
    setEditingItemId(null);
    setDraft(emptyDraft(draft.category));
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (editingItemId === id) handleCancelEditItem();
  };

  // Reviewed rows from the "Scan Bill" dialog are appended to the cart as
  // new items — the user has already confirmed each one, so this behaves
  // like a batch "Add Item". Store name / date are only filled in if the
  // user hasn't already typed something in those fields.
  const handleScanConfirm = (result: ScanBillResult) => {
    const defaultCategory = categories[0]?.name || "Other";
    const newItems: ShoppingItem[] = result.items.map((it) => ({
      id: uuid(),
      itemName: it.itemName,
      category: defaultCategory,
      quantity: it.quantity,
      unit: "Piece" as Unit,
      unitPrice: it.unitPrice,
      total: calcItemTotal(it.quantity, it.unitPrice),
    }));
    setItems((prev) => [...prev, ...newItems]);
    if (result.storeName && !storeName.trim()) setStoreName(result.storeName);
    if (result.date) setDate(result.date);
    showToast(`Added ${newItems.length} item${newItems.length === 1 ? "" : "s"} from scanned bill`);
  };

  const handleSave = async () => {
    setError(null);
    if (!user) return;
    if (!date) {
      setError("Shopping date is required.");
      return;
    }
    if (items.length === 0) {
      setError("Add at least one item before saving.");
      return;
    }
    setSaving(true);
    try {
      // Persist any brand-new categories used on this trip.
      const existingCatNames = new Set(categoryOptions.map((c) => c.toLowerCase()));
      const newCatNames = new Set(
        items.map((it) => it.category).filter((c) => c && !existingCatNames.has(c.toLowerCase()))
      );
      for (const name of newCatNames) {
        await categoriesService.createCategory(user.uid, name);
      }

      // Keep "My Items" saved items + price history up to date.
      for (const it of items) {
        const match = savedItems.find((s) => s.name.toLowerCase() === it.itemName.toLowerCase());
        if (match) {
          if (match.lastPrice !== it.unitPrice) {
            await savedItemsService.recordItemPurchase(user.uid, match.id, it.unitPrice, storeName, date);
          }
        } else {
          await savedItemsService.createSavedItem(user.uid, {
            name: it.itemName,
            category: it.category,
            defaultUnit: it.unit as Unit,
            lastPrice: it.unitPrice,
            store: storeName,
          });
        }
      }

      const payload = {
        title: title.trim() || "Shopping Trip",
        storeName: storeName.trim() || "Unnamed Store",
        shoppingDate: date,
        items,
        subtotal: totals.subtotal,
        discountType,
        discountValue: Number(discountValue) || 0,
        discountAmount: totals.discountAmount,
        taxPercentage: Number(taxPercentage) || 0,
        taxAmount: totals.taxAmount,
        otherCharges: Number(otherCharges) || 0,
        grandTotal: totals.grandTotal,
        notes: notes.trim() || undefined,
      };

      let savedTripId: string;
      if (isEdit && tripId) {
        await tripsService.updateTrip(user.uid, tripId, payload);
        savedTripId = tripId;
      } else {
        savedTripId = await tripsService.createTrip(user.uid, payload);
      }

      await Promise.all([refreshTrips(), refreshCategories(), refreshSavedItems()]);
      showToast(isEdit ? "Shopping trip updated" : "Shopping trip saved");
      navigate(`/history/${savedTripId}`);
    } catch (e) {
      setError(getFriendlyErrorMessage(e, "Unable to save this shopping trip."));
    } finally {
      setSaving(false);
    }
  };

  if (loadingTrip) return <FullPageLoader label="Loading shopping trip…" />;

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <PageHeader
        title={isEdit ? "Edit Shopping" : "New Shopping"}
        subtitle="Add your items and we'll calculate the totals automatically."
        action={
          <Button variant="outlined" startIcon={<DocumentScannerIcon />} onClick={() => setScanOpen(true)} fullWidth>
            Scan Bill
          </Button>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Reveal delay={0.05}>
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Shopping date"
                type="date"
                fullWidth
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Autocomplete
                freeSolo
                openOnFocus
                options={storeOptions}
                inputValue={storeName}
                onInputChange={(_, val) => setStoreName(val)}
                renderInput={(params) => <TextField {...params} label="Store / Shop name" placeholder="e.g. XYZ Supermarket" />}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Autocomplete
                freeSolo
                openOnFocus
                options={titleOptions}
                inputValue={title}
                onInputChange={(_, val) => setTitle(val)}
                renderInput={(params) => <TextField {...params} label="Shopping title" placeholder="e.g. Monthly Grocery Shopping" />}
              />
            </Grid>
            <Grid size={12}>
              <TextField label="Notes" fullWidth multiline minRows={1} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Grid>
          </Grid>
        </CardContent>
      </Card>
      </Reveal>

      <Reveal delay={0.1}>
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            {editingItemId ? "Edit Item" : "Add Item"}
          </Typography>
          <Grid container spacing={1.5} alignItems="flex-start">
            <Grid size={{ xs: 12, sm: 3 }}>
              <Autocomplete
                freeSolo
                openOnFocus
                options={itemNameOptions}
                inputValue={draft.itemName}
                onInputChange={(_, val) => setDraft((d) => ({ ...d, itemName: val }))}
                renderInput={(params) => <TextField {...params} label="Item name" required placeholder="Type or click to pick from before" />}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 2 }}>
              <Autocomplete
                freeSolo
                openOnFocus
                options={categoryOptions}
                value={draft.category}
                onInputChange={(_, val) => setDraft((d) => ({ ...d, category: val }))}
                renderInput={(params) => <TextField {...params} label="Category" />}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 1.5 }}>
              <TextField
                label="Qty"
                type="number"
                fullWidth
                value={draft.quantity}
                onChange={(e) => setDraft((d) => ({ ...d, quantity: e.target.value }))}
                slotProps={{ htmlInput: { min: 0, step: "any" } }}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 1.8 }}>
              <Autocomplete
                freeSolo
                openOnFocus
                options={UNITS as unknown as string[]}
                value={draft.unit}
                onInputChange={(_, val) => setDraft((d) => ({ ...d, unit: val }))}
                renderInput={(params) => <TextField {...params} label="Unit" />}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 1.8 }}>
              <TextField
                label="Unit price"
                type="number"
                fullWidth
                value={draft.unitPrice}
                onChange={(e) => setDraft((d) => ({ ...d, unitPrice: e.target.value }))}
                slotProps={{
                  htmlInput: { min: 0, step: "any" },
                  input: { startAdornment: <InputAdornment position="start">{currency}</InputAdornment> },
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 1.9 }}>
              <Stack direction="row" spacing={1}>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<AddCircleIcon />}
                  disabled={!draftValid}
                  onClick={handleAddOrUpdateItem}
                >
                  {editingItemId ? "Update" : "Add"}
                </Button>
                {editingItemId && (
                  <Button variant="text" onClick={handleCancelEditItem}>
                    Cancel
                  </Button>
                )}
              </Stack>
            </Grid>
            <Grid size={12}>
              <TextField
                label="Item notes (optional)"
                fullWidth
                size="small"
                value={draft.notes}
                onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>
      </Reveal>

      <Reveal delay={0.15}>
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            Cart ({items.length} {items.length === 1 ? "item" : "items"})
          </Typography>
          {items.length === 0 ? (
            <Typography color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
              No items yet. Add your first item above.
            </Typography>
          ) : isMobile ? (
            <Stack spacing={1.5}>
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <MotionPaper
                    key={item.id}
                    variant="outlined"
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 40 }}
                    transition={ROW_TRANSITION}
                    sx={{ p: 1.5 }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Box>
                        <Typography fontWeight={600}>{item.itemName}</Typography>
                        <Stack direction="row" spacing={0.5} sx={{ mt: 0.5 }}>
                          <Chip size="small" label={item.category} />
                          <Chip size="small" variant="outlined" label={`${item.quantity} ${item.unit}`} />
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {formatCurrency(item.unitPrice, currency)} each
                        </Typography>
                      </Box>
                      <Stack alignItems="flex-end" spacing={0.5}>
                        <Typography fontWeight={700}>{formatCurrency(item.total, currency)}</Typography>
                        <Stack direction="row">
                          <IconButton size="small" onClick={() => handleEditItem(item)}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => handleDeleteItem(item.id)}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      </Stack>
                    </Stack>
                  </MotionPaper>
                ))}
              </AnimatePresence>
            </Stack>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Item</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell align="right">Qty</TableCell>
                    <TableCell>Unit</TableCell>
                    <TableCell align="right">Price</TableCell>
                    <TableCell align="right">Total</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <MotionTableRow
                        key={item.id}
                        hover
                        layout
                        selected={editingItemId === item.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={ROW_TRANSITION}
                      >
                        <TableCell>
                          {item.itemName}
                          {item.notes && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              {item.notes}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={item.category} />
                        </TableCell>
                        <TableCell align="right">{item.quantity}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell align="right">{formatCurrency(item.unitPrice, currency)}</TableCell>
                        <TableCell align="right">
                          <Typography fontWeight={700}>{formatCurrency(item.total, currency)}</Typography>
                        </TableCell>
                        <TableCell align="right">
                          <IconButton size="small" onClick={() => handleEditItem(item)}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => handleDeleteItem(item.id)}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </MotionTableRow>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
      </Reveal>

      <Reveal delay={0.2}>
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            Discounts, Tax & Charges
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField label="Discount type" select fullWidth value={discountType} onChange={(e) => setDiscountType(e.target.value as DiscountType)}>
                <MenuItem value="fixed">Fixed amount</MenuItem>
                <MenuItem value="percentage">Percentage</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                label={discountType === "percentage" ? "Discount (%)" : "Discount amount"}
                type="number"
                fullWidth
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                slotProps={{ htmlInput: { min: 0, step: "any" } }}
                error={discountExceedsSubtotal}
                helperText={discountExceedsSubtotal ? "Capped at subtotal" : " "}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                label="Tax (%)"
                type="number"
                fullWidth
                value={taxPercentage}
                onChange={(e) => setTaxPercentage(e.target.value)}
                slotProps={{ htmlInput: { min: 0, step: "any" } }}
                helperText="Optional"
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                label="Other charges"
                type="number"
                fullWidth
                value={otherCharges}
                onChange={(e) => setOtherCharges(e.target.value)}
                slotProps={{ htmlInput: { min: 0, step: "any" } }}
                helperText="Delivery, packaging, etc."
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>
      </Reveal>

      <Reveal delay={0.25}>
      <Card
        variant="outlined"
        sx={{
          position: { sm: "sticky" },
          bottom: 16,
          mb: 3,
          borderColor: "primary.main",
          background: (t) =>
            `linear-gradient(135deg, ${alpha(t.palette.primary.main, t.palette.mode === "light" ? 0.05 : 0.1)}, ${t.palette.background.paper})`,
        }}
      >
        <CardContent>
          <Stack spacing={0.75}>
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">Subtotal</Typography>
              <Typography>{formatCurrency(totals.subtotal, currency)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">Discount</Typography>
              <Typography color="error.main">- {formatCurrency(totals.discountAmount, currency)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">Tax</Typography>
              <Typography>+ {formatCurrency(totals.taxAmount, currency)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">Other Charges</Typography>
              <Typography>+ {formatCurrency(Number(otherCharges) || 0, currency)}</Typography>
            </Stack>
            <Divider sx={{ my: 1 }} />
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="h6" fontWeight={800}>
                Grand Total
              </Typography>
              <Typography variant="h6" fontWeight={800} color="primary.main">
                {formatCurrency(totals.grandTotal, currency)}
              </Typography>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
      </Reveal>

      <Stack direction="row" justifyContent="flex-end" spacing={2}>
        <Button variant="outlined" onClick={() => navigate(-1)} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" size="large" startIcon={<SaveIcon />} onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Shopping"}
        </Button>
      </Stack>

      <ScanBillDialog
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onConfirm={handleScanConfirm}
        currency={currency}
      />
    </Box>
  );
}
