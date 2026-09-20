import { useState } from "react";
import { Box, Button, Card, CardContent, Chip, TextField } from "@mui/material";
import Stack from "../components/common/Stack";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import * as categoriesService from "../services/categoriesService";
import { getFriendlyErrorMessage } from "../lib/errors";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import { CardListSkeleton } from "../components/common/LoadingState";
import { PageHeader, Reveal } from "../components/common/Motion";

export default function CategoriesPage() {
  const { user } = useAuth();
  const { categories, trips, loading, refreshCategories } = useShoppingData();
  const { showToast } = useToast();
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const usageCount = (name: string) => trips.filter((t) => t.items.some((it) => it.category === name)).length;

  const handleAdd = async () => {
    const name = newName.trim();
    if (!name || !user) return;
    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      showToast("That category already exists", "warning");
      return;
    }
    setAdding(true);
    try {
      await categoriesService.createCategory(user.uid, name);
      await refreshCategories();
      setNewName("");
      showToast("Category added");
    } catch (e) {
      showToast(getFriendlyErrorMessage(e, "Unable to add category."), "error");
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !pendingDeleteId) return;
    try {
      await categoriesService.deleteCategory(user.uid, pendingDeleteId);
      await refreshCategories();
      showToast("Category deleted");
    } catch (e) {
      showToast(getFriendlyErrorMessage(e, "Unable to delete category."), "error");
    } finally {
      setPendingDeleteId(null);
    }
  };

  return (
    <Box sx={{ maxWidth: 720, mx: "auto" }}>
      <PageHeader title="Categories" subtitle="Organize your shopping items into categories. Create your own alongside the defaults." />

      <Reveal delay={0.05}>
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction="row" spacing={1.5}>
            <TextField
              label="New category name"
              fullWidth
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleAdd} disabled={adding || !newName.trim()}>
              Add
            </Button>
          </Stack>
        </CardContent>
      </Card>
      </Reveal>

      <Reveal delay={0.1}>
      <Card variant="outlined">
        <CardContent>
          {loading ? (
            <CardListSkeleton count={4} />
          ) : categories.length === 0 ? (
            <EmptyState icon={CategoryOutlinedIcon} title="No categories yet" description="Add your first category above." />
          ) : (
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {categories.map((cat) => (
                <Chip
                  key={cat.id}
                  label={`${cat.name} (${usageCount(cat.name)})`}
                  variant="outlined"
                  onDelete={cat.isDefault ? undefined : () => setPendingDeleteId(cat.id)}
                  deleteIcon={<DeleteOutlineIcon />}
                  sx={{ py: 2.5 }}
                />
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
      </Reveal>

      <ConfirmDialog
        open={!!pendingDeleteId}
        title="Delete category?"
        message="Existing shopping items keep their category label, but it will no longer appear in the picker."
        onConfirm={handleDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </Box>
  );
}
