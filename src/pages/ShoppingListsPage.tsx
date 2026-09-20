import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Card, CardContent, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, MenuItem, TextField, Typography } from "@mui/material";
import Stack from "../components/common/Stack";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ShoppingCartCheckoutIcon from "@mui/icons-material/ShoppingCartCheckout";
import ChecklistOutlinedIcon from "@mui/icons-material/ChecklistOutlined";
import { v4 as uuid } from "uuid";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import * as shoppingListService from "../services/shoppingListService";
import { UNITS, type ShoppingList, type ShoppingListItem, type Unit } from "../types";
import { getFriendlyErrorMessage } from "../lib/errors";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import { CardListSkeleton } from "../components/common/LoadingState";
import { PageHeader, StaggerGroup, StaggerItem, HoverLift } from "../components/common/Motion";

export default function ShoppingListsPage() {
  const { user } = useAuth();
  const { shoppingLists, categories, loading, refreshShoppingLists } = useShoppingData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [pendingDelete, setPendingDelete] = useState<ShoppingList | null>(null);
  const [activeList, setActiveList] = useState<ShoppingList | null>(null);
  const [itemDraft, setItemDraft] = useState({ name: "", category: "", quantity: "1", unit: "Piece" as Unit });

  const openList = (list: ShoppingList) => setActiveList(list);

  const handleCreate = async () => {
    if (!user || !newTitle.trim()) return;
    try {
      const id = await shoppingListService.createShoppingList(user.uid, { title: newTitle.trim(), items: [] });
      await refreshShoppingLists();
      showToast("Shopping list created");
      setNewTitle("");
      setCreateOpen(false);
      const created = { id, userId: user.uid, title: newTitle.trim(), items: [], createdAt: Date.now(), updatedAt: Date.now() };
      setActiveList(created);
    } catch (e) {
      showToast(getFriendlyErrorMessage(e, "Unable to create list."), "error");
    }
  };

  const handleDelete = async () => {
    if (!user || !pendingDelete) return;
    try {
      await shoppingListService.deleteShoppingList(user.uid, pendingDelete.id);
      await refreshShoppingLists();
      showToast("List deleted");
      if (activeList?.id === pendingDelete.id) setActiveList(null);
    } catch (e) {
      showToast(getFriendlyErrorMessage(e, "Unable to delete list."), "error");
    } finally {
      setPendingDelete(null);
    }
  };

  const persistListItems = async (list: ShoppingList, items: ShoppingListItem[]) => {
    if (!user) return;
    const updated = { ...list, items };
    setActiveList(updated);
    await shoppingListService.updateShoppingList(user.uid, list.id, { items });
    await refreshShoppingLists();
  };

  const handleAddItem = async () => {
    if (!activeList || !itemDraft.name.trim()) return;
    const newItem: ShoppingListItem = {
      id: uuid(),
      itemName: itemDraft.name.trim(),
      category: itemDraft.category || "Other",
      quantity: Number(itemDraft.quantity) || 1,
      unit: itemDraft.unit,
      purchased: false,
    };
    await persistListItems(activeList, [...activeList.items, newItem]);
    setItemDraft({ name: "", category: "", quantity: "1", unit: "Piece" });
  };

  const handleTogglePurchased = async (item: ShoppingListItem) => {
    if (!activeList) return;
    await persistListItems(
      activeList,
      activeList.items.map((it) => (it.id === item.id ? { ...it, purchased: !it.purchased } : it))
    );
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!activeList) return;
    await persistListItems(activeList, activeList.items.filter((it) => it.id !== itemId));
  };

  const handleConvertToShopping = (list: ShoppingList) => {
    navigate("/shopping/new", {
      state: {
        prefillItems: list.items.map((it) => ({
          itemName: it.itemName,
          category: it.category,
          quantity: it.quantity,
          unit: it.unit,
          unitPrice: it.estimatedPrice || 0,
        })),
        prefillTitle: list.title,
      },
    });
  };

  return (
    <Box>
      <PageHeader
        title="Shopping Lists"
        subtitle="Plan what to buy, then convert the list into a completed shopping trip."
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)} fullWidth>
            New List
          </Button>
        }
      />

      {loading ? (
        <CardListSkeleton count={3} />
      ) : shoppingLists.length === 0 ? (
        <Card variant="outlined">
          <EmptyState
            icon={ChecklistOutlinedIcon}
            title="No shopping lists yet"
            description="Create a list of things you plan to buy."
            actionLabel="New List"
            onAction={() => setCreateOpen(true)}
          />
        </Card>
      ) : (
        <StaggerGroup>
        <Grid container spacing={2}>
          {shoppingLists.map((list) => {
            const purchasedCount = list.items.filter((i) => i.purchased).length;
            return (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={list.id}>
                <StaggerItem sx={{ height: "100%" }}>
                <HoverLift sx={{ height: "100%" }}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Typography fontWeight={600} sx={{ cursor: "pointer" }} onClick={() => openList(list)}>
                        {list.title}
                      </Typography>
                      <IconButton size="small" onClick={() => setPendingDelete(list)}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                    <Chip size="small" sx={{ mt: 1 }} label={`${purchasedCount}/${list.items.length} purchased`} />
                    <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                      <Button size="small" onClick={() => openList(list)}>
                        Open
                      </Button>
                      <Button
                        size="small"
                        startIcon={<ShoppingCartCheckoutIcon />}
                        disabled={list.items.length === 0}
                        onClick={() => handleConvertToShopping(list)}
                      >
                        Convert
                      </Button>
                    </Stack>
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

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>New Shopping List</DialogTitle>
        <DialogContent>
          <TextField autoFocus label="List title" fullWidth value={newTitle} onChange={(e) => setNewTitle(e.target.value)} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate} disabled={!newTitle.trim()}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!activeList} onClose={() => setActiveList(null)} maxWidth="sm" fullWidth>
        {activeList && (
          <>
            <DialogTitle>{activeList.title}</DialogTitle>
            <DialogContent>
              <Grid container spacing={1} sx={{ mb: 2 }}>
                <Grid size={4}>
                  <TextField label="Item" size="small" fullWidth value={itemDraft.name} onChange={(e) => setItemDraft((d) => ({ ...d, name: e.target.value }))} />
                </Grid>
                <Grid size={3}>
                  <TextField label="Category" select size="small" fullWidth value={itemDraft.category} onChange={(e) => setItemDraft((d) => ({ ...d, category: e.target.value }))}>
                    {categories.map((c) => (
                      <MenuItem key={c.id} value={c.name}>
                        {c.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={2}>
                  <TextField label="Qty" type="number" size="small" fullWidth value={itemDraft.quantity} onChange={(e) => setItemDraft((d) => ({ ...d, quantity: e.target.value }))} />
                </Grid>
                <Grid size={2}>
                  <TextField label="Unit" select size="small" fullWidth value={itemDraft.unit} onChange={(e) => setItemDraft((d) => ({ ...d, unit: e.target.value as Unit }))}>
                    {UNITS.map((u) => (
                      <MenuItem key={u} value={u}>
                        {u}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={1}>
                  <IconButton color="primary" onClick={handleAddItem} disabled={!itemDraft.name.trim()}>
                    <AddIcon />
                  </IconButton>
                </Grid>
              </Grid>

              <Stack spacing={0.5}>
                {activeList.items.length === 0 && (
                  <Typography color="text.secondary" sx={{ textAlign: "center", py: 2 }}>
                    No items yet — add some above.
                  </Typography>
                )}
                {activeList.items.map((item) => (
                  <Stack key={item.id} direction="row" alignItems="center" spacing={1}>
                    <Checkbox checked={item.purchased} onChange={() => handleTogglePurchased(item)} />
                    <Typography
                      sx={{ flexGrow: 1, textDecoration: item.purchased ? "line-through" : "none", color: item.purchased ? "text.secondary" : "text.primary" }}
                    >
                      {item.itemName} — {item.quantity} {item.unit}
                    </Typography>
                    <Chip size="small" label={item.category} />
                    <IconButton size="small" onClick={() => handleRemoveItem(item.id)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                ))}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button onClick={() => setActiveList(null)}>Close</Button>
              <Button
                variant="contained"
                startIcon={<ShoppingCartCheckoutIcon />}
                disabled={activeList.items.length === 0}
                onClick={() => handleConvertToShopping(activeList)}
              >
                Convert to Shopping
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete shopping list?"
        message="Are you sure you want to delete this shopping list?"
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </Box>
  );
}
