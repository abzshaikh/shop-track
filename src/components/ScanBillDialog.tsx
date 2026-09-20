// "Scan Bill" — lets the user photograph or upload a receipt, runs on-device
// OCR (Tesseract.js — no server, no API key, no cost) to pull out raw text,
// then runs that text through the heuristic parser in lib/receiptParser.ts.
//
// OCR + regex parsing is never perfect, so nothing here is auto-saved: the
// user always lands on an editable review table (rows can be fixed, removed,
// or added) and the items only reach the cart when they press "Add to Cart".
import { useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  TextField,
  Typography,
} from "@mui/material";
import Stack from "./common/Stack";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import { v4 as uuid } from "uuid";
import { parseReceiptText } from "../lib/receiptParser";
import { formatCurrency } from "../lib/currency";
import type { Currency } from "../types";

interface ReviewRow {
  id: string;
  include: boolean;
  itemName: string;
  quantity: string;
  unitPrice: string;
}

export interface ScanBillResult {
  items: { itemName: string; quantity: number; unitPrice: number }[];
  storeName?: string;
  date?: string;
}

interface ScanBillDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (result: ScanBillResult) => void;
  currency: Currency;
}

type Stage = "start" | "scanning" | "review";

export default function ScanBillDialog({ open, onClose, onConfirm, currency }: ScanBillDialogProps) {
  const [stage, setStage] = useState<Stage>("start");
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [storeName, setStoreName] = useState<string | undefined>(undefined);
  const [date, setDate] = useState<string | undefined>(undefined);
  const [grandTotal, setGrandTotal] = useState<number | undefined>(undefined);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setStage("start");
    setProgress(0);
    setProgressLabel("");
    setError(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    setRows([]);
    setStoreName(undefined);
    setDate(undefined);
    setGrandTotal(undefined);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setError(null);
    setImagePreview(URL.createObjectURL(file));
    setStage("scanning");
    setProgress(0);
    setProgressLabel("Loading OCR engine…");
    try {
      // Lazy-loaded so the ~2MB Tesseract.js bundle is never fetched unless
      // someone actually opens the scan dialog.
      const { default: Tesseract } = await import("tesseract.js");
      const result = await Tesseract.recognize(file, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setProgressLabel("Reading receipt…");
            setProgress(Math.round((m.progress || 0) * 100));
          } else if (m.status) {
            setProgressLabel(m.status.charAt(0).toUpperCase() + m.status.slice(1));
          }
        },
      });
      const parsed = parseReceiptText(result.data.text);
      setStoreName(parsed.storeName);
      setDate(parsed.date);
      setGrandTotal(parsed.grandTotal);
      setRows(
        parsed.items.map((it) => ({
          id: uuid(),
          include: true,
          itemName: it.itemName,
          quantity: String(it.quantity),
          unitPrice: String(it.unitPrice),
        }))
      );
      if (parsed.items.length === 0) {
        setError(
          "Couldn't confidently detect any line items on this receipt. Try a clearer, well-lit photo, or add items manually below."
        );
      }
      setStage("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong reading this image. Please try another photo.");
      setStage("start");
    }
  };

  const updateRow = (id: string, patch: Partial<ReviewRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const addBlankRow = () => {
    setRows((prev) => [...prev, { id: uuid(), include: true, itemName: "", quantity: "1", unitPrice: "" }]);
  };

  const includedRows = rows.filter((r) => r.include && r.itemName.trim() && Number(r.quantity) > 0 && Number(r.unitPrice) >= 0);

  const handleConfirm = () => {
    onConfirm({
      items: includedRows.map((r) => ({
        itemName: r.itemName.trim(),
        quantity: Number(r.quantity) || 1,
        unitPrice: Number(r.unitPrice) || 0,
      })),
      storeName,
      date,
    });
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Scan Bill</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity={stage === "review" ? "warning" : "error"} sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {stage === "start" && (
          <Stack spacing={2} sx={{ py: 2 }}>
            <Typography color="text.secondary">
              Take a photo of a receipt or upload one from your device. This runs entirely on your device — the
              image is never uploaded anywhere — and you'll be able to review and fix everything before it's added
              to your cart.
            </Typography>
            <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap" }}>
              <Button
                variant="contained"
                startIcon={<PhotoCameraIcon />}
                onClick={() => cameraInputRef.current?.click()}
              >
                Take Photo
              </Button>
              <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => fileInputRef.current?.click()}>
                Upload Image
              </Button>
            </Stack>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </Stack>
        )}

        {stage === "scanning" && (
          <Stack spacing={2} sx={{ py: 3 }}>
            {imagePreview && (
              <Box
                component="img"
                src={imagePreview}
                alt="Receipt preview"
                sx={{ maxHeight: 200, objectFit: "contain", mx: "auto", borderRadius: 1, border: "1px solid", borderColor: "divider" }}
              />
            )}
            <Typography align="center" color="text.secondary">
              {progressLabel || "Reading receipt…"}
            </Typography>
            <LinearProgress variant={progress > 0 ? "determinate" : "indeterminate"} value={progress} />
          </Stack>
        )}

        {stage === "review" && (
          <Stack spacing={2} sx={{ py: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Here's what we could read. Fix anything that's wrong, remove lines that aren't items, and add anything
              we missed — nothing is saved until you add it to your cart.
            </Typography>

            {(storeName || date || grandTotal !== undefined) && (
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                {storeName && <Alert severity="info" sx={{ py: 0 }}>Store: {storeName}</Alert>}
                {date && <Alert severity="info" sx={{ py: 0 }}>Date: {date}</Alert>}
                {grandTotal !== undefined && (
                  <Alert severity="info" sx={{ py: 0 }}>Total on receipt: {formatCurrency(grandTotal, currency)}</Alert>
                )}
              </Stack>
            )}

            <Stack spacing={1}>
              {rows.map((row) => (
                <Stack key={row.id} direction="row" spacing={1} alignItems="center">
                  <Checkbox
                    checked={row.include}
                    onChange={(e) => updateRow(row.id, { include: e.target.checked })}
                  />
                  <TextField
                    size="small"
                    label="Item"
                    value={row.itemName}
                    onChange={(e) => updateRow(row.id, { itemName: e.target.value })}
                    sx={{ flex: 2, minWidth: 100 }}
                  />
                  <TextField
                    size="small"
                    label="Qty"
                    type="number"
                    value={row.quantity}
                    onChange={(e) => updateRow(row.id, { quantity: e.target.value })}
                    sx={{ width: 80 }}
                    slotProps={{ htmlInput: { min: 0, step: "any" } }}
                  />
                  <TextField
                    size="small"
                    label="Price"
                    type="number"
                    value={row.unitPrice}
                    onChange={(e) => updateRow(row.id, { unitPrice: e.target.value })}
                    sx={{ width: 100 }}
                    slotProps={{ htmlInput: { min: 0, step: "any" } }}
                  />
                  <IconButton size="small" onClick={() => removeRow(row.id)}>
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
            </Stack>

            <Button startIcon={<AddCircleOutlineIcon />} onClick={addBlankRow} sx={{ alignSelf: "flex-start" }}>
              Add a line
            </Button>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose}>{stage === "review" ? "Discard" : "Cancel"}</Button>
        {stage === "review" && (
          <Button variant="contained" onClick={handleConfirm} disabled={includedRows.length === 0}>
            Add {includedRows.length || ""} Item{includedRows.length === 1 ? "" : "s"} to Cart
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
