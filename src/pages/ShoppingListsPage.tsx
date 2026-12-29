import { useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Card, Checkbox, LinearProgress, Link, MenuItem, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { v4 as uuid } from "uuid";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import * as shoppingListService from "../services/shoppingListService";
import { UNITS, type ShoppingList, type ShoppingListItem, type Unit } from "../types";
import { pluralise } from "../lib/currency";
import BusyButton from "../components/common/BusyButton";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import IconAction from "../components/common/IconAction";
import PageHeader from "../components/common/PageHeader";
import Pager, { usePages } from "../components/common/Pager";
import SearchField from "../components/common/SearchField";
import SlideOver from "../components/common/SlideOver";
import { RowsSkeleton } from "../components/common/LoadingState";

export default function ShoppingListsPage() {
  const { user } = useAuth();
  const { shoppingLists, categories, trips, loading, refreshShoppingLists } = useShoppingData();
  const { showToast, showError } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [titleError, setTitleError] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ShoppingList | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [activeList, setActiveList] = useState<ShoppingList | null>(null);
  const [nameError, setNameError] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const defaultCategory = trips[0]?.items[0]?.category || categories[0]?.name || "";
  const categoryNames = useMemo(() => Array.from(new Set([...categories.map((c) => c.name), "Other"])), [categories]);
  const [itemDraft, setItemDraft] = useState({ name: "", category: "", quantity: "1", unit: "Piece" as Unit });
  const itemCategory = itemDraft.category || (categoryNames.includes(defaultCategory) ? defaultCategory : "Other");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shoppingLists.filter((l) => !q || l.title.toLowerCase().includes(q) || l.items.some((i) => i.itemName.toLowerCase().includes(q)));
  }, [shoppingLists, search]);
  const { visible, ...pager } = usePages(filtered);

  const openCreate = () => {
    setTitleError(false);
    setCreateOpen(true);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) {
      setTitleError(true);
      return;
    }
    if (!user || creating) return;
    setCreating(true);
    try {
      const id = await shoppingListService.createShoppingList(user.uid, { title, items: [] });
      setNewTitle("");
      setCreateOpen(false);
      setActiveList({ id, userId: user.uid, title, items: [], createdAt: Date.now(), updatedAt: Date.now() });
      await refreshShoppingLists();
      showToast("List created");
    } catch (err) {
      showError(err, "We couldn't create this list. Check your connection and try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !pendingDelete) return;
    setDeleting(true);
    try {
      await shoppingListService.deleteShoppingList(user.uid, pendingDelete.id);
      if (activeList?.id === pendingDelete.id) setActiveList(null);
      await refreshShoppingLists();
      showToast("List deleted");
    } catch (e) {
      showError(e, "We couldn't delete this list, so it's still here. Check your connection and try again.");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  // Shows the change straight away, and puts the list back if saving fails.
  const persistListItems = async (list: ShoppingList, items: ShoppingListItem[]): Promise<boolean> => {
    if (!user) return false;
    setActiveList({ ...list, items });
    try {
      await shoppingListService.updateShoppingList(user.uid, list.id, { items });
      await refreshShoppingLists();
      return true;
    } catch (e) {
      setActiveList(list);
      showError(e, "We couldn't save that change to the list. Check your connection and try again.");
      return false;
    }
  };

  const handleAddItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeList) return;
    if (!itemDraft.name.trim()) {
      nameRef.current?.focus();
      setNameError(true);
      return;
    }
    const previous = itemDraft;
    const newItem: ShoppingListItem = {
      id: uuid(),
      itemName: itemDraft.name.trim(),
      category: itemCategory,
      quantity: Number(itemDraft.quantity) || 1,
      unit: itemDraft.unit,
      purchased: false,
    };
    setItemDraft({ name: "", category: itemDraft.category, quantity: "1", unit: "Piece" });
    nameRef.current?.focus();
    if (!(await persistListItems(activeList, [...activeList.items, newItem]))) setItemDraft(previous);
  };

  const handleTogglePurchased = (item: ShoppingListItem) => {
    if (!activeList) return;
    void persistListItems(activeList, activeList.items.map((it) => (it.id === item.id ? { ...it, purchased: !it.purchased } : it)));
  };

  const handleRemoveItem = (itemId: string) => {
    if (!activeList) return;
    void persistListItems(activeList, activeList.items.filter((it) => it.id !== itemId));
  };

  const handleConvertToShopping = (list: ShoppingList) => {
    if (list.items.length === 0) {
      showToast("Add something to this list first, then turn it into a trip.", "info");
      return;
    }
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

  const createButton = (
    <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
      Create list
    </Button>
  );

  return (
    <>
      <PageHeader title="Shopping lists" description="Plan what to buy, tick it off in the shop, then turn the list into a trip." action={createButton} />

      <Card>
        <Box sx={{ p: 2, maxWidth: 480 }}>
          <SearchField label="Search lists" placeholder="List name or item" value={search} onChange={setSearch} />
        </Box>
        {loading ? (
          <Box sx={{ borderTop: 1, borderColor: "divider" }}>
            <RowsSkeleton rows={4} />
          </Box>
        ) : filtered.length === 0 ? (
          <Box sx={{ borderTop: 1, borderColor: "divider" }}>
            {shoppingLists.length === 0 ? (
              <EmptyState title="No lists yet" description="Write down what you need before you go, so nothing gets forgotten and the bill is half done when you're back." action={createButton} />
            ) : (
              <EmptyState title="No lists match" description="Try another word, or clear the search to see every list." action={<Button variant="contained" onClick={() => setSearch("")}>Clear search</Button>} />
            )}
          </Box>
        ) : (
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {visible.map((list) => {
              const bought = list.items.filter((i) => i.purchased).length;
              const total = list.items.length;
              return (
                <Box
                  component="li"
                  key={list.id}
                  sx={{ display: "grid", alignItems: "center", columnGap: 2, rowGap: 0.5, gridTemplateColumns: { xs: "minmax(0, 1fr) auto", sm: "minmax(0, 5fr) minmax(0, 4fr) auto" }, px: { xs: 2, sm: 3 }, py: 1, borderTop: 1, borderColor: "divider" }}
                >
                  <Link underline="hover" component="button" type="button" onClick={() => setActiveList(list)} sx={{ textAlign: "left", minHeight: 44, fontSize: "1rem", overflowWrap: "anywhere" }}>
                    {list.title}
                  </Link>
                  <Box sx={{ gridRow: { xs: 2, sm: "auto" }, gridColumn: { xs: "1 / -1", sm: "auto" }, display: "flex", alignItems: "center", gap: 2, pb: { xs: 1, sm: 0 } }}>
                    {total > 0 && <LinearProgress variant="determinate" value={(bought / total) * 100} aria-label={`${list.title}: ${bought} of ${total} bought`} sx={{ flex: 1, maxWidth: 160 }} />}
                    <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                      {total === 0 ? "Empty" : bought === total ? "All bought" : `${bought} of ${total} bought`}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <Button onClick={() => handleConvertToShopping(list)}>Turn into trip</Button>
                    <IconAction label={`Delete ${list.title}`} tooltip="Delete list" icon={DeleteOutlineIcon} danger onClick={() => setPendingDelete(list)} />
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
        {!loading && <Pager {...pager} noun="lists" />}
      </Card>

      <SlideOver
        open={createOpen}
        title="Create list"
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
        footer={
          <>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <BusyButton type="submit" busy={creating} busyLabel="Creating…">
              Create list
            </BusyButton>
          </>
        }
      >
        <TextField
          autoFocus
          label="List name"
          required
          fullWidth
          placeholder="e.g. Weekend groceries"
          value={newTitle}
          onChange={(e) => { setNewTitle(e.target.value); setTitleError(false); }}
          onFocus={() => setTitleError(false)}
          error={titleError}
          helperText={titleError ? "Give the list a name so you can find it later." : "You can add items next."}
        />
      </SlideOver>

      <SlideOver
        open={!!activeList}
        title={activeList?.title ?? ""}
        description={activeList && activeList.items.length > 0 ? `${activeList.items.filter((i) => i.purchased).length} of ${pluralise(activeList.items.length, "item")} bought` : undefined}
        onClose={() => setActiveList(null)}
        width={520}
        footer={
          activeList && (
            <Button variant="contained" onClick={() => handleConvertToShopping(activeList)}>
              Turn into trip
            </Button>
          )
        }
      >
        {activeList && (
          <>
            <Box component="form" noValidate onSubmit={handleAddItem} sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", alignItems: "start", mb: 3 }}>
              <TextField
                label="Item"
                required
                autoFocus={activeList.items.length === 0}
                inputRef={nameRef}
                placeholder="e.g. Onions"
                value={itemDraft.name}
                onChange={(e) => { setItemDraft((d) => ({ ...d, name: e.target.value })); setNameError(false); }}
                onFocus={() => setNameError(false)}
                error={nameError}
                helperText={nameError ? "Enter what you need to buy." : undefined}
                sx={{ gridColumn: "1 / -1" }}
              />
              <TextField label="Quantity" type="number" value={itemDraft.quantity} onChange={(e) => setItemDraft((d) => ({ ...d, quantity: e.target.value }))} slotProps={{ htmlInput: { min: 0, step: "any", inputMode: "decimal" } }} />
              <TextField label="Unit" select value={itemDraft.unit} onChange={(e) => setItemDraft((d) => ({ ...d, unit: e.target.value as Unit }))}>
                {UNITS.map((u) => (
                  <MenuItem key={u} value={u}>
                    {u}
                  </MenuItem>
                ))}
              </TextField>
              <TextField label="Category" select value={itemCategory} onChange={(e) => setItemDraft((d) => ({ ...d, category: e.target.value }))}>
                {categoryNames.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>
              <Button type="submit" variant="outlined" startIcon={<AddIcon />} sx={{ mt: "25px", minHeight: 48 }}>
                Add item
              </Button>
            </Box>

            {activeList.items.length === 0 ? (
              <Typography color="text.secondary" sx={{ borderTop: 1, borderColor: "divider", pt: 3, textAlign: "center" }}>
                Nothing on this list yet.
              </Typography>
            ) : (
              <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, mx: -1.5 }}>
                {activeList.items.map((item) => (
                  <Box component="li" key={item.id} className="line-in" sx={{ display: "flex", alignItems: "center", borderTop: 1, borderColor: "divider", py: 0.5 }}>
                    <Box component="label" sx={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", cursor: "pointer" }}>
                      <Checkbox checked={item.purchased} onChange={() => handleTogglePurchased(item)} />
                      <Box sx={{ minWidth: 0, color: item.purchased ? "text.secondary" : undefined }}>
                        <Typography component="span" sx={{ display: "block", overflowWrap: "anywhere", textDecoration: item.purchased ? "line-through" : undefined }}>
                          {item.itemName}
                        </Typography>
                        <Typography component="span" variant="body2" color="text.secondary">
                          {item.quantity} {item.unit}, {item.category}
                        </Typography>
                      </Box>
                    </Box>
                    <IconAction label={`Remove ${item.itemName}`} icon={DeleteOutlineIcon} danger onClick={() => handleRemoveItem(item.id)} />
                  </Box>
                ))}
              </Box>
            )}
          </>
        )}
      </SlideOver>

      <ConfirmDialog
        open={!!pendingDelete}
        title={`Delete "${pendingDelete?.title ?? ""}"?`}
        message={`This deletes the list and the ${pluralise(pendingDelete?.items.length ?? 0, "item")} on it. Trips you already saved are not affected.`}
        confirmLabel="Delete list"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
