import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Alert, Autocomplete, Box, Button, Card, InputAdornment, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DocumentScannerIcon from "@mui/icons-material/DocumentScannerOutlined";
import { v4 as uuid } from "uuid";
import { format, formatDistanceToNow, parseISO } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import { TABULAR } from "../contexts/ThemeModeContext";
import { clearDraft, readDraft, useDraftAutosave } from "../hooks/useTripDraft";
import { getFriendlyErrorMessage } from "../lib/errors";
import { calcItemTotal, calcSubtotal, computeTripTotals } from "../lib/calculations";
import { formatCurrency, pluralise } from "../lib/currency";
import { CURRENCIES, UNITS, type DiscountType, type ShoppingItem, type Unit } from "../types";
import * as tripsService from "../services/tripsService";
import * as categoriesService from "../services/categoriesService";
import * as savedItemsService from "../services/savedItemsService";
import { PageSkeleton } from "../components/common/LoadingState";
import ScanBillDialog, { type ScanBillResult } from "../components/ScanBillDialog";
import PageHeader from "../components/common/PageHeader";
import BusyButton from "../components/common/BusyButton";
import IconAction from "../components/common/IconAction";
import { Receipt, ReceiptLine, ReceiptRule, ReceiptTotal } from "../components/common/Receipt";

interface DraftItem {
  id: string;
  itemName: string;
  category: string;
  quantity: string;
  unit: Unit | string;
  unitPrice: string;
  notes: string;
}

interface TripDraft {
  date: string;
  storeName: string;
  title: string;
  notes: string;
  items: ShoppingItem[];
  discountType: DiscountType;
  discountValue: string;
  taxPercentage: string;
  otherCharges: string;
  item: DraftItem;
}

type ItemErrors = Partial<Record<"itemName" | "quantity" | "unitPrice", string>>;

const today = () => format(new Date(), "yyyy-MM-dd");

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

function itemFieldError(field: keyof ItemErrors, draft: DraftItem): string | undefined {
  if (field === "itemName" && !draft.itemName.trim()) return "Enter what you bought.";
  if (field === "quantity" && !(Number(draft.quantity) > 0)) return "Enter a quantity above 0.";
  if (field === "unitPrice" && !(Number(draft.unitPrice) >= 0)) return "Enter a price of 0 or more.";
  return undefined;
}

export default function ShoppingCartPage({ duplicate = false }: { duplicate?: boolean }) {
  const { user, profile } = useAuth();
  const { trips, categories, savedItems, refreshTrips, refreshCategories, refreshSavedItems } = useShoppingData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { tripId } = useParams();
  const location = useLocation();
  const prefill = (location.state as { prefillItems?: Array<Pick<ShoppingItem, "itemName" | "category" | "quantity" | "unit" | "unitPrice">>; prefillTitle?: string } | null) || null;

  const isEdit = !!tripId && !duplicate;
  const isPlainNew = !tripId && !prefill?.prefillItems;
  const currency = profile?.currency || "INR";
  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? currency;
  const fmt = (v: number) => formatCurrency(v, currency);

  // An unfinished new trip from earlier, if there is one.
  const [restored] = useState(() => (isPlainNew ? readDraft<TripDraft>(user?.uid) : null));
  const saved = restored?.data;
  const [showRestored, setShowRestored] = useState(!!restored);

  const [loadingTrip, setLoadingTrip] = useState(!!tripId);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState(() => saved?.date ?? today());
  const [dateError, setDateError] = useState(false);
  const [storeName, setStoreName] = useState(saved?.storeName ?? "");
  const [title, setTitle] = useState(() => saved?.title ?? ((!tripId && prefill?.prefillTitle) || ""));
  const [notes, setNotes] = useState(saved?.notes ?? "");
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
      : (saved?.items ?? [])
  );
  const [discountType, setDiscountType] = useState<DiscountType>(saved?.discountType ?? "fixed");
  const [discountValue, setDiscountValue] = useState(saved?.discountValue ?? "0");
  const [taxPercentage, setTaxPercentage] = useState(saved?.taxPercentage ?? String(profile?.defaultTaxPercentage ?? 0));
  const [otherCharges, setOtherCharges] = useState(saved?.otherCharges ?? "0");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);

  // Start from the category used most recently rather than the first in the alphabet.
  const defaultCategory = trips[0]?.items[0]?.category || categories[0]?.name || "Groceries";
  const [draft, setDraft] = useState<DraftItem>(() => saved?.item ?? emptyDraft(defaultCategory));
  const [itemErrors, setItemErrors] = useState<ItemErrors>({});

  const nameRef = useRef<HTMLInputElement>(null);
  const quantityRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);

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
        if (cancelled) return;
        if (!existing) {
          setError("This trip isn't in your history any more. Go back to shopping history to pick another.");
          return;
        }
        setDate(duplicate ? today() : existing.shoppingDate);
        setStoreName(existing.storeName);
        setTitle(duplicate ? `${existing.title} (Copy)` : existing.title);
        setNotes(existing.notes || "");
        setItems(existing.items.map((it) => ({ ...it, id: duplicate ? uuid() : it.id })));
        setDiscountType(existing.discountType);
        setDiscountValue(String(existing.discountValue));
        setTaxPercentage(String(existing.taxPercentage));
        setOtherCharges(String(existing.otherCharges));
      } catch (e) {
        if (!cancelled) setError(getFriendlyErrorMessage(e, "We couldn't open this trip. Check your connection and try again."));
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

  const draftData: TripDraft = { date, storeName, title, notes, items, discountType, discountValue, taxPercentage, otherCharges, item: draft };
  const nothingEntered = items.length === 0 && ![storeName, title, notes, draft.itemName, draft.unitPrice, draft.notes].some((v) => v.trim());
  useDraftAutosave(user?.uid, isPlainNew && !finished, draftData, nothingEntered);

  // Edits to a saved trip aren't backed up, so warn before the tab closes.
  useEffect(() => {
    if (isPlainNew || !touched || finished) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isPlainNew, touched, finished]);

  const discardDraft = () => {
    clearDraft(user?.uid);
    setShowRestored(false);
    setDate(today());
    setStoreName("");
    setTitle("");
    setNotes("");
    setItems([]);
    setDiscountType("fixed");
    setDiscountValue("0");
    setTaxPercentage(String(profile?.defaultTaxPercentage ?? 0));
    setOtherCharges("0");
    setEditingItemId(null);
    setDraft(emptyDraft(defaultCategory));
    setItemErrors({});
    setError(null);
  };

  const totals = useMemo(
    () => computeTripTotals(items, discountType, Number(discountValue) || 0, Number(taxPercentage) || 0, Number(otherCharges) || 0),
    [items, discountType, discountValue, taxPercentage, otherCharges]
  );
  const charges = Math.max(0, Number(otherCharges) || 0);
  const discountCapped = discountType === "fixed" && Number(discountValue) > totals.subtotal && totals.subtotal > 0;

  const checkField = (field: keyof ItemErrors) => setItemErrors((prev) => ({ ...prev, [field]: itemFieldError(field, draft) }));
  const clearField = (field: keyof ItemErrors) => setItemErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const handleAddOrUpdateItem = () => {
    const errors: ItemErrors = {
      itemName: itemFieldError("itemName", draft),
      quantity: itemFieldError("quantity", draft),
      unitPrice: itemFieldError("unitPrice", draft),
    };
    const firstBad = errors.itemName ? nameRef : errors.quantity ? quantityRef : errors.unitPrice ? priceRef : null;
    // Focus first: arriving in a field clears its message, so the messages go on after.
    firstBad?.current?.focus();
    setItemErrors(errors);
    if (firstBad) return;
    const quantity = Number(draft.quantity);
    const unitPrice = Number(draft.unitPrice);
    const newItem: ShoppingItem = {
      id: editingItemId || uuid(),
      itemName: draft.itemName.trim(),
      category: draft.category.trim() || "Other",
      quantity,
      unit: (draft.unit as Unit) || "Piece",
      unitPrice,
      total: calcItemTotal(quantity, unitPrice),
      notes: draft.notes.trim() || undefined,
    };
    setTouched(true);
    setError(null);
    if (editingItemId) {
      setItems((prev) => prev.map((it) => (it.id === editingItemId ? newItem : it)));
      setEditingItemId(null);
    } else {
      setItems((prev) => [...prev, newItem]);
    }
    setDraft(emptyDraft(draft.category));
    // Ready for the next item. Not on touch screens, where the keyboard and
    // suggestions would cover the line that was just added.
    if (window.matchMedia("(pointer: fine)").matches) nameRef.current?.focus();
  };

  const addOnEnter = (e: KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    handleAddOrUpdateItem();
  };

  const handleEditItem = (item: ShoppingItem) => {
    setEditingItemId(item.id);
    setItemErrors({});
    setDraft({
      id: item.id,
      itemName: item.itemName,
      category: item.category,
      quantity: String(item.quantity),
      unit: item.unit,
      unitPrice: String(item.unitPrice),
      notes: item.notes || "",
    });
    nameRef.current?.focus();
    nameRef.current?.scrollIntoView({ block: "center" });
  };

  const handleCancelEditItem = () => {
    setEditingItemId(null);
    setItemErrors({});
    setDraft(emptyDraft(draft.category));
  };

  const handleDeleteItem = (id: string) => {
    setTouched(true);
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (editingItemId === id) handleCancelEditItem();
  };

  // Reviewed rows from the scanner are appended to the trip as new items — the
  // user has already confirmed each one. The shop name is only filled in if
  // the field is still empty.
  const handleScanConfirm = (result: ScanBillResult) => {
    const newItems: ShoppingItem[] = result.items.map((it) => ({
      id: uuid(),
      itemName: it.itemName,
      category: defaultCategory,
      quantity: it.quantity,
      unit: "Piece" as Unit,
      unitPrice: it.unitPrice,
      total: calcItemTotal(it.quantity, it.unitPrice),
    }));
    setTouched(true);
    setItems((prev) => [...prev, ...newItems]);
    if (result.storeName && !storeName.trim()) setStoreName(result.storeName);
    if (result.date) setDate(result.date);
    showToast(`Added ${pluralise(newItems.length, "item")} from the bill`);
  };

  const handleSave = async () => {
    setError(null);
    if (!user) return;
    if (!date) {
      dateRef.current?.focus();
      setDateError(true);
      return;
    }
    if (items.length === 0) {
      setError("Add at least one item, then save the trip.");
      nameRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      // Persist any brand-new categories used on this trip.
      const existingCatNames = new Set(categoryOptions.map((c) => c.toLowerCase()));
      const newCatNames = new Set(items.map((it) => it.category).filter((c) => c && !existingCatNames.has(c.toLowerCase())));
      for (const name of newCatNames) {
        await categoriesService.createCategory(user.uid, name);
      }

      // Keep "My items" saved items + price history up to date.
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

      setFinished(true);
      if (isPlainNew) clearDraft(user.uid);
      await Promise.all([refreshTrips(), refreshCategories(), refreshSavedItems()]);
      showToast(isEdit ? "Changes saved" : "Trip saved");
      navigate(`/history/${savedTripId}`);
    } catch (e) {
      setError(getFriendlyErrorMessage(e, "We couldn't save this trip. Everything you entered is still here, so check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  if (loadingTrip) return <PageSkeleton />;

  // The bill stays short enough to sit beside the form without its own scrollbar.
  const earlier = items.length > 8 ? items.slice(0, items.length - 6) : [];

  const pageTitle = isEdit ? "Edit trip" : "Add trip";
  const saveLabel = isEdit ? "Save changes" : "Save trip";
  const actions = (
    <>
      <Button onClick={() => navigate(-1)}>Cancel</Button>
      <BusyButton busy={saving} busyLabel="Saving…" onClick={handleSave} size="large" sx={{ flexGrow: 1 }}>
        {saveLabel}
      </BusyButton>
    </>
  );

  return (
    <Box onChange={() => setTouched(true)}>
      <PageHeader
        title={pageTitle}
        description="Add what you bought. The bill totals itself as you go."
        action={
          <Button variant="outlined" startIcon={<DocumentScannerIcon />} onClick={() => setScanOpen(true)}>
            Scan bill
          </Button>
        }
      />

      {showRestored && restored && (
        <Alert
          severity="info"
          sx={{ mb: 3 }}
          action={
            <>
              <Button size="small" onClick={discardDraft}>Discard draft</Button>
              <Button size="small" onClick={() => setShowRestored(false)}>Keep draft</Button>
            </>
          }
        >
          Draft restored from {formatDistanceToNow(restored.updatedAt, { addSuffix: true })}.
        </Alert>
      )}

      <Box sx={{ display: "grid", gap: { xs: 3, lg: 4 }, alignItems: "start", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 380px" } }}>
        <Box sx={{ display: "grid", gap: 3, minWidth: 0 }}>
          <Card component="section" aria-labelledby="trip-heading" sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography id="trip-heading" variant="h2" sx={{ mb: 2 }}>
              Where and when
            </Typography>
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" } }}>
              <Autocomplete
                freeSolo
                openOnFocus
                options={storeOptions}
                inputValue={storeName}
                onInputChange={(_, val) => setStoreName(val)}
                renderInput={(params) => <TextField {...params} label="Shop" placeholder="e.g. Reliance Fresh" />}
              />
              <TextField
                label="Date"
                type="date"
                fullWidth
                required
                value={date}
                inputRef={dateRef}
                onChange={(e) => { setDate(e.target.value); setDateError(false); }}
                onBlur={() => setDateError(!date)}
                onFocus={() => setDateError(false)}
                error={dateError}
                helperText={dateError ? "Pick the day you went shopping." : undefined}
              />
              <Autocomplete
                freeSolo
                openOnFocus
                options={titleOptions}
                inputValue={title}
                onInputChange={(_, val) => setTitle(val)}
                renderInput={(params) => <TextField {...params} label="Trip name (optional)" placeholder="e.g. Monthly groceries" />}
              />
              <TextField label="Notes (optional)" fullWidth multiline minRows={1} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Box>
          </Card>

          <Card component="section" aria-labelledby="items-heading">
            <Box sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography id="items-heading" variant="h2" sx={{ mb: 2 }}>
                {editingItemId ? "Edit item" : "Items"}
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gap: 2,
                  alignItems: "start",
                  gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(6, minmax(0, 1fr))" },
                  "& > .name": { gridColumn: { xs: "1 / -1", sm: "span 4" } },
                  "& > .cat": { gridColumn: { xs: "1 / -1", sm: "span 2" } },
                  "& > .third": { gridColumn: { sm: "span 2" } },
                  "& > .price": { gridColumn: { xs: "1 / -1", sm: "span 2" } },
                }}
              >
                <Autocomplete
                  className="name"
                  freeSolo
                  openOnFocus
                  options={itemNameOptions}
                  inputValue={draft.itemName}
                  onInputChange={(_, val) => { setDraft((d) => ({ ...d, itemName: val })); if (val) clearField("itemName"); }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      inputRef={nameRef}
                      label="Item"
                      required
                      placeholder="e.g. Toor dal"
                      onFocus={() => clearField("itemName")}
                      error={!!itemErrors.itemName}
                      helperText={itemErrors.itemName}
                    />
                  )}
                />
                <Autocomplete
                  className="cat"
                  freeSolo
                  openOnFocus
                  options={categoryOptions}
                  value={draft.category}
                  onInputChange={(_, val) => setDraft((d) => ({ ...d, category: val }))}
                  renderInput={(params) => <TextField {...params} label="Category" />}
                />
                <TextField
                  className="third"
                  label="Quantity"
                  type="number"
                  required
                  fullWidth
                  inputRef={quantityRef}
                  value={draft.quantity}
                  onChange={(e) => { setDraft((d) => ({ ...d, quantity: e.target.value })); clearField("quantity"); }}
                  onBlur={() => checkField("quantity")}
                  onFocus={() => clearField("quantity")}
                  onKeyDown={addOnEnter}
                  error={!!itemErrors.quantity}
                  helperText={itemErrors.quantity}
                  slotProps={{ htmlInput: { min: 0, step: "any", inputMode: "decimal" } }}
                />
                <Autocomplete
                  className="third"
                  freeSolo
                  openOnFocus
                  options={UNITS as unknown as string[]}
                  value={draft.unit}
                  onInputChange={(_, val) => setDraft((d) => ({ ...d, unit: val }))}
                  renderInput={(params) => <TextField {...params} label="Unit" />}
                />
                <TextField
                  className="price"
                  label="Price per unit"
                  type="number"
                  fullWidth
                  inputRef={priceRef}
                  value={draft.unitPrice}
                  onChange={(e) => { setDraft((d) => ({ ...d, unitPrice: e.target.value })); clearField("unitPrice"); }}
                  onBlur={() => checkField("unitPrice")}
                  onFocus={() => clearField("unitPrice")}
                  onKeyDown={addOnEnter}
                  error={!!itemErrors.unitPrice}
                  helperText={itemErrors.unitPrice}
                  placeholder="0.00"
                  slotProps={{
                    htmlInput: { min: 0, step: "any", inputMode: "decimal" },
                    input: { startAdornment: <InputAdornment position="start">{symbol}</InputAdornment> },
                  }}
                />
                <TextField
                  label="Item note (optional)"
                  fullWidth
                  value={draft.notes}
                  onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
                  onKeyDown={addOnEnter}
                  sx={{ gridColumn: { xs: "1 / -1", sm: "span 4" } }}
                />
                <Box sx={{ gridColumn: { xs: "1 / -1", sm: "span 2" }, display: "flex", gap: 1, pt: { sm: "25px" } }}>
                  {editingItemId && (
                    <Button onClick={handleCancelEditItem} sx={{ minHeight: 48 }}>
                      Cancel
                    </Button>
                  )}
                  <Button variant="outlined" startIcon={editingItemId ? undefined : <AddIcon />} onClick={handleAddOrUpdateItem} sx={{ flexGrow: 1, minHeight: 48 }}>
                    {editingItemId ? "Update item" : "Add item"}
                  </Button>
                </Box>
              </Box>
            </Box>

            {items.length === 0 ? (
              <Box sx={{ borderTop: 1, borderColor: "divider", bgcolor: "sunken", px: 3, py: 4, textAlign: "center" }}>
                <Typography color="text.secondary">Nothing on the bill yet. Add an item above, or scan a paper bill.</Typography>
              </Box>
            ) : (
              <>
                {/* Phone: stacked rows */}
                <Box component="ul" sx={{ display: { xs: "block", sm: "none" }, listStyle: "none", m: 0, p: 0 }}>
                  {items.map((item) => (
                    <Box component="li" key={item.id} className="line-in" sx={{ display: "flex", alignItems: "center", gap: 1, pl: 2, pr: 0.5, py: 1.5, borderTop: 1, borderColor: "divider", bgcolor: editingItemId === item.id ? "action.selected" : undefined }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 500, overflowWrap: "anywhere" }}>{item.itemName}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={TABULAR}>
                          {item.quantity} {item.unit} at {fmt(item.unitPrice)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {item.category}{item.notes ? `. ${item.notes}` : ""}
                        </Typography>
                      </Box>
                      <Typography sx={{ fontWeight: 500, ...TABULAR }}>{fmt(item.total)}</Typography>
                      <Box sx={{ display: "flex" }}>
                        <IconAction label={`Edit ${item.itemName}`} icon={EditOutlinedIcon} onClick={() => handleEditItem(item)} sx={{ width: 40 }} />
                        <IconAction label={`Remove ${item.itemName}`} icon={DeleteOutlineIcon} danger onClick={() => handleDeleteItem(item.id)} sx={{ width: 40 }} />
                      </Box>
                    </Box>
                  ))}
                </Box>
                <TableContainer sx={{ display: { xs: "none", sm: "block" }, borderTop: 1, borderColor: "divider" }}>
                  <Table aria-label="Items on this bill">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ pl: 3 }}>Item</TableCell>
                        <TableCell>Category</TableCell>
                        <TableCell align="right">Quantity</TableCell>
                        <TableCell align="right">Price</TableCell>
                        <TableCell align="right">Total</TableCell>
                        <TableCell><span className="visually-hidden">Actions</span></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {items.map((item) => (
                        <TableRow key={item.id} className="line-in" selected={editingItemId === item.id}>
                          <TableCell sx={{ pl: 3, overflowWrap: "anywhere" }}>
                            <Typography sx={{ fontWeight: 500 }}>{item.itemName}</Typography>
                            {item.notes && <Typography variant="body2" color="text.secondary">{item.notes}</Typography>}
                          </TableCell>
                          <TableCell>{item.category}</TableCell>
                          <TableCell align="right" sx={{ whiteSpace: "nowrap", ...TABULAR }}>{item.quantity} {item.unit}</TableCell>
                          <TableCell align="right" sx={TABULAR}>{fmt(item.unitPrice)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 500, ...TABULAR }}>{fmt(item.total)}</TableCell>
                          <TableCell align="right" sx={{ py: 0.5, pr: 1, whiteSpace: "nowrap" }}>
                            <IconAction label={`Edit ${item.itemName}`} tooltip="Edit item" icon={EditOutlinedIcon} onClick={() => handleEditItem(item)} />
                            <IconAction label={`Remove ${item.itemName}`} tooltip="Remove item" icon={DeleteOutlineIcon} danger onClick={() => handleDeleteItem(item.id)} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}
          </Card>

          <Card component="section" aria-labelledby="extras-heading" sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography id="extras-heading" variant="h2" sx={{ mb: 2 }}>
              Discount, tax and charges
            </Typography>
            <Box sx={{ display: "grid", gap: 2, alignItems: "start", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
              <TextField label="Discount type" select fullWidth value={discountType} onChange={(e) => { setTouched(true); setDiscountType(e.target.value as DiscountType); }}>
                <MenuItem value="fixed">Fixed amount</MenuItem>
                <MenuItem value="percentage">Percentage</MenuItem>
              </TextField>
              <TextField
                label={discountType === "percentage" ? "Discount (%)" : `Discount (${symbol})`}
                type="number"
                fullWidth
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                slotProps={{ htmlInput: { min: 0, step: "any", inputMode: "decimal" } }}
                helperText={discountCapped ? "Limited to the item total" : undefined}
              />
              <TextField
                label="Tax (%)"
                type="number"
                fullWidth
                value={taxPercentage}
                onChange={(e) => setTaxPercentage(e.target.value)}
                slotProps={{ htmlInput: { min: 0, step: "any", inputMode: "decimal" } }}
              />
              <TextField
                label={`Other charges (${symbol})`}
                type="number"
                fullWidth
                value={otherCharges}
                onChange={(e) => setOtherCharges(e.target.value)}
                slotProps={{ htmlInput: { min: 0, step: "any", inputMode: "decimal" } }}
                helperText="Delivery or packing"
              />
            </Box>
          </Card>
        </Box>

        <Box sx={{ position: { lg: "sticky" }, top: { lg: 88 }, minWidth: 0 }}>
          <Receipt label="Bill so far">
            <Typography variant="h2" sx={{ overflowWrap: "anywhere" }}>
              {storeName.trim() || "Your bill"}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {date ? format(parseISO(date), "d MMMM yyyy") : "No date yet"}, {pluralise(items.length, "item")}
            </Typography>
            <ReceiptRule />
            {earlier.length > 0 && <ReceiptLine muted label={pluralise(earlier.length, "earlier item")} amount={fmt(calcSubtotal(earlier))} />}
            {items.slice(earlier.length).map((it) => (
              <ReceiptLine key={it.id} className="line-in" label={it.itemName} amount={fmt(it.total)} />
            ))}
            {items.length > 0 && <ReceiptRule />}
            <ReceiptLine muted label="Items" amount={fmt(totals.subtotal)} />
            {totals.discountAmount > 0 && <ReceiptLine muted label="Discount" amount={`−${fmt(totals.discountAmount)}`} />}
            {totals.taxAmount > 0 && <ReceiptLine muted label={`Tax at ${Number(taxPercentage)}%`} amount={fmt(totals.taxAmount)} />}
            {charges > 0 && <ReceiptLine muted label="Other charges" amount={fmt(charges)} />}
            <ReceiptRule />
            <Box aria-live="polite">
              <ReceiptTotal amount={fmt(totals.grandTotal)} />
            </Box>
          </Receipt>
          {error && (
            <Alert severity="error" sx={{ mt: 2 }} role="alert">
              {error}
            </Alert>
          )}
          <Box sx={{ display: { xs: "none", sm: "flex" }, gap: 1, mt: 2 }}>{actions}</Box>
        </Box>
      </Box>

      {/* Phone: total and save stay within reach, above the menu bar */}
      <Box
        sx={{ display: { xs: "flex", sm: "none" }, alignItems: "center", gap: 1, position: "sticky", bottom: "calc(61px + env(safe-area-inset-bottom))", zIndex: 2, mx: -2, px: 2, py: 1, mt: 3, bgcolor: "background.paper", borderTop: 1, borderColor: "divider" }}
      >
        {actions}
      </Box>

      <ScanBillDialog open={scanOpen} onClose={() => setScanOpen(false)} onConfirm={handleScanConfirm} currency={currency} />
    </Box>
  );
}
