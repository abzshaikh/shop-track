import { useMemo, useRef, useState, type FormEvent } from "react";
import { Box, Button, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import { TABULAR } from "../contexts/ThemeModeContext";
import * as categoriesService from "../services/categoriesService";
import { categoryTotals } from "../lib/bill";
import { formatCurrency } from "../lib/currency";
import type { Category } from "../types";
import BusyButton from "../components/common/BusyButton";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import IconAction from "../components/common/IconAction";
import PageHeader from "../components/common/PageHeader";
import Pager, { usePages } from "../components/common/Pager";
import SearchField from "../components/common/SearchField";
import { RowsSkeleton } from "../components/common/LoadingState";

export default function CategoriesPage() {
  const { user, profile } = useAuth();
  const { categories, trips, loading, refreshCategories } = useShoppingData();
  const { showToast, showError } = useToast();
  const currency = profile?.currency || "INR";
  const [newName, setNewName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const usage = useMemo(() => {
    const spent = new Map(categoryTotals(trips).map((c) => [c.name, c.amount]));
    const count = new Map<string, number>();
    for (const t of trips) for (const name of new Set(t.items.map((i) => i.category))) count.set(name, (count.get(name) || 0) + 1);
    return { spent, count };
  }, [trips]);

  const filtered = useMemo(() => categories.filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase())), [categories, search]);
  const { visible, ...pager } = usePages(filtered);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    const problem = !name ? "Enter a name for the category." : categories.some((c) => c.name.toLowerCase() === name.toLowerCase()) ? `"${name}" is already in your list. Try another name.` : null;
    if (problem) {
      setNameError(problem);
      return;
    }
    if (!user || adding) return;
    setAdding(true);
    try {
      await categoriesService.createCategory(user.uid, name);
      await refreshCategories();
      setNewName("");
      inputRef.current?.focus();
      showToast("Category added");
    } catch (err) {
      showError(err, "We couldn't add this category. Check your connection and try again.");
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !pendingDelete) return;
    setDeleting(true);
    try {
      await categoriesService.deleteCategory(user.uid, pendingDelete.id);
      await refreshCategories();
      showToast("Category deleted");
    } catch (e) {
      showError(e, "We couldn't delete this category, so it's still here. Check your connection and try again.");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  return (
    <>
      <PageHeader title="Categories" description="Sort what you buy so your bills and reports group it for you." />

      <Card>
        <Box sx={{ p: 2, display: "grid", gap: 2, alignItems: "start", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" } }}>
          <SearchField label="Search categories" value={search} onChange={setSearch} />
          <Box component="form" noValidate onSubmit={handleAdd} sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}>
            <TextField
              label="New category"
              fullWidth
              inputRef={inputRef}
              placeholder="e.g. Pet food"
              value={newName}
              onChange={(e) => { setNewName(e.target.value); setNameError(null); }}
              onFocus={() => setNameError(null)}
              error={!!nameError}
              helperText={nameError}
            />
            <BusyButton type="submit" busy={adding} busyLabel="Adding…" startIcon={<AddIcon />} aria-label="Add category" sx={{ mt: "25px", minHeight: 48 }}>
              Add
            </BusyButton>
          </Box>
        </Box>
        {loading ? (
          <Box sx={{ borderTop: 1, borderColor: "divider" }}>
            <RowsSkeleton />
          </Box>
        ) : filtered.length === 0 ? (
          <Box sx={{ borderTop: 1, borderColor: "divider" }}>
            {categories.length === 0 ? (
              <EmptyState title="No categories yet" description="Add one to start grouping what you buy, like Groceries or Household." action={<Button variant="contained" onClick={() => inputRef.current?.focus()}>Add category</Button>} />
            ) : (
              <EmptyState title="No categories match" description="Try another word, or clear the search to see them all." action={<Button variant="contained" onClick={() => setSearch("")}>Clear search</Button>} />
            )}
          </Box>
        ) : (
          <TableContainer sx={{ borderTop: 1, borderColor: "divider" }}>
            <Table aria-label="Categories">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ pl: { xs: 2, sm: 3 } }}>Category</TableCell>
                  <TableCell align="right">Trips</TableCell>
                  <TableCell align="right">Spent</TableCell>
                  <TableCell><span className="visually-hidden">Actions</span></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((cat) => {
                  const used = usage.count.get(cat.name) || 0;
                  return (
                    <TableRow key={cat.id} sx={{ height: 56 }}>
                      <TableCell sx={{ pl: { xs: 2, sm: 3 }, py: 0.5, fontWeight: 500, overflowWrap: "break-word" }}>{cat.name}</TableCell>
                      <TableCell align="right" sx={{ color: used ? undefined : "text.secondary", ...TABULAR }}>{used}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap", color: used ? undefined : "text.secondary", ...TABULAR }}>{formatCurrency(usage.spent.get(cat.name) || 0, currency)}</TableCell>
                      <TableCell align="right" sx={{ py: 0.5, pr: { xs: 1, sm: 2 }, pl: 0, width: { xs: 64, sm: 96 } }}>
                        {cat.isDefault ? (
                          <Typography variant="body2" color="text.secondary" sx={{ pr: 1, whiteSpace: "nowrap" }}>Built in</Typography>
                        ) : (
                          <IconAction label={`Delete ${cat.name}`} tooltip="Delete category" icon={DeleteOutlineIcon} danger onClick={() => setPendingDelete(cat)} />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {!loading && <Pager {...pager} noun="categories" />}
      </Card>

      <ConfirmDialog
        open={!!pendingDelete}
        title={`Delete "${pendingDelete?.name ?? ""}"?`}
        message="Items already on your bills keep this label. It just won't be offered for new ones."
        confirmLabel="Delete category"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
