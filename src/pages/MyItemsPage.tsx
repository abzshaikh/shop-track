import { useMemo, useState } from "react";
import { Box, Button, Card, CardContent, Chip, Dialog, DialogContent, DialogTitle, Grid, IconButton, MenuItem, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import Stack from "../components/common/Stack";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import TimelineOutlinedIcon from "@mui/icons-material/TimelineOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import { format, parseISO } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import * as savedItemsService from "../services/savedItemsService";
import { UNITS, type SavedItem, type Unit } from "../types";
import { formatCurrency } from "../lib/currency";
import { getFriendlyErrorMessage } from "../lib/errors";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import { CardListSkeleton } from "../components/common/LoadingState";
import { PageHeader, Reveal, StaggerGroup, StaggerItem, HoverLift } from "../components/common/Motion";

const emptyForm = { name: "", category: "", defaultUnit: "Piece" as Unit, lastPrice: "" };

export default function MyItemsPage() {
  const { user, profile } = useAuth();
  const { savedItems, categories, loading, refreshSavedItems } = useShoppingData();
  const { showToast } = useToast();
  const currency = profile?.currency || "INR";

  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [historyItem, setHistoryItem] = useState<SavedItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SavedItem | null>(null);
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () => savedItems.filter((i) => i.name.toLowerCase().includes(search.trim().toLowerCase())),
    [savedItems, search]
  );

  const handleAdd = async () => {
    if (!user || !form.name.trim()) return;
    setSaving(true);
    try {
      await savedItemsService.createSavedItem(user.uid, {
        name: form.name.trim(),
        category: form.category || "Other",
        defaultUnit: form.defaultUnit,
        lastPrice: Number(form.lastPrice) || 0,
      });
      await refreshSavedItems();
      setForm(emptyForm);
      showToast("Item saved");
    } catch (e) {
      showToast(getFriendlyErrorMessage(e, "Unable to save item."), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !pendingDelete) return;
    try {
      await savedItemsService.deleteSavedItem(user.uid, pendingDelete.id);
      await refreshSavedItems();
      showToast("Item removed");
    } catch (e) {
      showToast(getFriendlyErrorMessage(e, "Unable to remove item."), "error");
    } finally {
      setPendingDelete(null);
    }
  };

  const priceStats = (item: SavedItem) => {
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
  };

  return (
    <Box>
      <PageHeader
        title="My Items"
        subtitle="Save your frequently purchased items to add them to a cart faster and track their price over time."
      />

      <Reveal delay={0.05}>
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            Add Item
          </Typography>
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <TextField label="Item name" fullWidth value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, lg: 2 }}>
              <TextField label="Category" select fullWidth value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                {categories.map((c) => (
                  <MenuItem key={c.id} value={c.name}>
                    {c.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 4, lg: 2 }}>
              <TextField label="Default unit" select fullWidth value={form.defaultUnit} onChange={(e) => setForm((f) => ({ ...f, defaultUnit: e.target.value as Unit }))}>
                {UNITS.map((u) => (
                  <MenuItem key={u} value={u}>
                    {u}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 4, lg: 2 }}>
              <TextField label="Last price" type="number" fullWidth value={form.lastPrice} onChange={(e) => setForm((f) => ({ ...f, lastPrice: e.target.value }))} />
            </Grid>
            <Grid size={{ xs: 6, sm: 4, lg: 2 }}>
              <Button fullWidth variant="contained" sx={{ height: "100%" }} startIcon={<AddIcon />} disabled={saving || !form.name.trim()} onClick={handleAdd}>
                Add
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
      </Reveal>

      <TextField
        placeholder="Search your items…"
        fullWidth
        size="small"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 2, maxWidth: 360 }}
      />

      {loading ? (
        <CardListSkeleton count={4} />
      ) : filtered.length === 0 ? (
        <Card variant="outlined">
          <EmptyState icon={Inventory2OutlinedIcon} title="No saved items yet" description="Items you buy will also be saved here automatically after your first shopping trip." />
        </Card>
      ) : (
        <StaggerGroup>
        <Grid container spacing={2}>
          {filtered.map((item) => {
            const stats = priceStats(item);
            return (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={item.id}>
                <StaggerItem sx={{ height: "100%" }}>
                <HoverLift sx={{ height: "100%" }}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Box>
                        <Typography fontWeight={600}>{item.name}</Typography>
                        <Stack direction="row" spacing={0.5} sx={{ mt: 0.5 }}>
                          <Chip size="small" label={item.category} />
                          <Chip size="small" variant="outlined" label={item.defaultUnit} />
                        </Stack>
                      </Box>
                      <IconButton size="small" onClick={() => setPendingDelete(item)}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                    <Typography variant="h6" fontWeight={800} sx={{ mt: 1.5 }}>
                      {formatCurrency(item.lastPrice, currency)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Last price
                    </Typography>
                    <Box sx={{ mt: 1 }}>
                      <Button size="small" startIcon={<TimelineOutlinedIcon />} onClick={() => setHistoryItem(item)} disabled={!stats}>
                        Price history
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
                </HoverLift>
                </StaggerItem>
              </Grid>
            );
          })}
        </Grid>
        </StaggerGroup>
      )}

      <Dialog open={!!historyItem} onClose={() => setHistoryItem(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{historyItem?.name} — Price History</DialogTitle>
        <DialogContent>
          {historyItem &&
            (() => {
              const stats = priceStats(historyItem);
              return (
                <Box>
                  {stats && (
                    <Grid container spacing={1.5} sx={{ mb: 2 }}>
                      {[
                        { label: "Current", value: stats.current },
                        { label: "Previous", value: stats.previous },
                        { label: "Lowest", value: stats.lowest },
                        { label: "Highest", value: stats.highest },
                        { label: "Average", value: stats.average },
                      ].map((s) => (
                        <Grid size={{ xs: 6, sm: 4 }} key={s.label}>
                          <Typography variant="caption" color="text.secondary">
                            {s.label}
                          </Typography>
                          <Typography fontWeight={600}>
                            {s.value !== undefined ? formatCurrency(s.value, currency) : "—"}
                          </Typography>
                        </Grid>
                      ))}
                    </Grid>
                  )}
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Date</TableCell>
                        <TableCell>Store</TableCell>
                        <TableCell align="right">Price</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {[...historyItem.priceHistory]
                        .sort((a, b) => b.date.localeCompare(a.date))
                        .map((p, idx) => (
                          <TableRow key={idx}>
                            <TableCell>{format(parseISO(p.date), "d MMM yyyy")}</TableCell>
                            <TableCell>{p.store || "—"}</TableCell>
                            <TableCell align="right">{formatCurrency(p.price, currency)}</TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </Box>
              );
            })()}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Remove saved item?"
        message={`"${pendingDelete?.name}" will be removed from My Items. Past shopping trips are not affected.`}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </Box>
  );
}
