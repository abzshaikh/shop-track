// "Scan Bill" — lets the user photograph or upload a receipt, runs on-device
// OCR (Tesseract.js — no server, no API key, no cost) to pull out raw text,
// then runs that text through the heuristic parser in lib/receiptParser.ts.
//
// OCR + regex parsing is never perfect, so nothing here is auto-saved: the
// user always lands on an editable review table (rows can be fixed, removed,
// or added) and the items only reach the trip when they press "Add items".
import { useRef, useState } from "react";
import { Alert, Box, Button, Checkbox, LinearProgress, TextField, Typography } from "@mui/material";
import UploadFileIcon from "@mui/icons-material/UploadFileOutlined";
import PhotoCameraIcon from "@mui/icons-material/PhotoCameraOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import { format, parseISO } from "date-fns";
import IconAction from "./common/IconAction";
import SlideOver from "./common/SlideOver";
import { v4 as uuid } from "uuid";
import { parseReceiptText } from "../lib/receiptParser";
import { formatCurrency, pluralise } from "../lib/currency";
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
    setProgressLabel("Getting ready to read…");
    try {
      // Lazy-loaded so the ~2MB Tesseract.js bundle is never fetched unless
      // someone actually opens the scan dialog.
      const { default: Tesseract } = await import("tesseract.js");
      const result = await Tesseract.recognize(file, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setProgressLabel("Reading the bill…");
            setProgress(Math.round((m.progress || 0) * 100));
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
          "No items could be read from this photo. Add lines below, or scan again with a brighter, straighter photo."
        );
      }
      setStage("review");
    } catch (e) {
      console.error("Bill scan failed", e);
      setError("This photo couldn't be read. Check your connection, or try another photo.");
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
    if (includedRows.length === 0) {
      setError("Tick at least one line that has a name and a quantity, then add it.");
      return;
    }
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

  const confirmLabel = includedRows.length ? `Add ${pluralise(includedRows.length, "item")}` : "Add items";
  const found = [storeName && `Shop: ${storeName}`, date && `Date: ${format(parseISO(date), "d MMM yyyy")}`, grandTotal !== undefined && `Total on the bill: ${formatCurrency(grandTotal, currency)}`].filter(Boolean);

  return (
    <SlideOver
      open={open}
      title="Scan bill"
      description={stage === "review" ? "Fix anything that was misread. Nothing is added until you say so." : undefined}
      onClose={handleClose}
      width={600}
      footer={
        <>
          <Button onClick={handleClose}>{stage === "review" ? "Discard scan" : "Cancel"}</Button>
          {stage === "review" && (
            <Button variant="contained" onClick={handleConfirm}>
              {confirmLabel}
            </Button>
          )}
        </>
      }
    >
      {error && (
        <Alert severity={stage === "review" ? "warning" : "error"} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {stage === "start" && (
        <>
          <Typography sx={{ maxWidth: "60ch" }}>
            Take a photo of a paper bill, or pick one you already have. You can check every line before it goes on your trip.
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: "60ch" }}>
            The photo is read on this device and never uploaded. Flat, bright and straight works best.
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 3 }}>
            <Button variant="contained" startIcon={<PhotoCameraIcon />} onClick={() => cameraInputRef.current?.click()}>
              Take photo
            </Button>
            <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => fileInputRef.current?.click()}>
              Choose photo
            </Button>
          </Box>
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden aria-label="Take photo" onChange={(e) => handleFile(e.target.files?.[0])} />
          <input ref={fileInputRef} type="file" accept="image/*" hidden aria-label="Choose photo" onChange={(e) => handleFile(e.target.files?.[0])} />
        </>
      )}

      {stage === "scanning" && (
        <Box sx={{ display: "grid", gap: 2 }}>
          {imagePreview && <Box component="img" src={imagePreview} alt="The bill being read" sx={{ maxWidth: "100%", maxHeight: 280, objectFit: "contain", mx: "auto", borderRadius: "8px", border: 1, borderColor: "divider" }} />}
          <Typography role="status" color="text.secondary" align="center">
            {progressLabel}
          </Typography>
          <LinearProgress aria-label="Reading bill" variant={progress > 0 ? "determinate" : "indeterminate"} value={progress} />
        </Box>
      )}

      {stage === "review" && (
        <>
          {found.length > 0 && (
            <Box sx={{ mb: 3, p: 2, borderRadius: "8px", bgcolor: "sunken", border: 1, borderColor: "divider" }}>
              {found.map((f) => (
                <Typography key={String(f)} sx={{ overflowWrap: "anywhere" }}>{f}</Typography>
              ))}
            </Box>
          )}
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {rows.map((row, i) => {
              const n = row.itemName.trim() || `line ${i + 1}`;
              return (
                <Box
                  component="li"
                  key={row.id}
                  sx={{ display: "grid", columnGap: 1, rowGap: 1, alignItems: "end", py: 2, borderTop: 1, borderColor: "divider", gridTemplateColumns: { xs: "44px repeat(2, minmax(0, 1fr)) 44px", sm: "44px minmax(0, 1fr) 88px 112px 44px" }, opacity: row.include ? 1 : 0.6 }}
                >
                  <Checkbox checked={row.include} onChange={(e) => updateRow(row.id, { include: e.target.checked })} slotProps={{ input: { "aria-label": `Include ${n}` } }} sx={{ width: 44, height: 48 }} />
                  <TextField label="Item" value={row.itemName} onChange={(e) => updateRow(row.id, { itemName: e.target.value })} sx={{ gridColumn: { xs: "2 / 4", sm: "auto" } }} />
                  <TextField label="Quantity" type="number" value={row.quantity} onChange={(e) => updateRow(row.id, { quantity: e.target.value })} sx={{ gridColumn: { xs: "2", sm: "auto" }, gridRow: { xs: 2, sm: "auto" } }} slotProps={{ htmlInput: { min: 0, step: "any", inputMode: "decimal" } }} />
                  <TextField label="Price" type="number" value={row.unitPrice} onChange={(e) => updateRow(row.id, { unitPrice: e.target.value })} sx={{ gridColumn: { xs: "3", sm: "auto" }, gridRow: { xs: 2, sm: "auto" } }} slotProps={{ htmlInput: { min: 0, step: "any", inputMode: "decimal" } }} />
                  <IconAction label={`Remove ${n}`} tooltip="Remove line" icon={DeleteOutlineIcon} danger onClick={() => removeRow(row.id)} sx={{ gridColumn: { xs: "4", sm: "auto" }, gridRow: { xs: 1, sm: "auto" }, height: 48 }} />
                </Box>
              );
            })}
          </Box>
          <Button startIcon={<AddIcon />} onClick={addBlankRow} sx={{ mt: 1 }}>
            Add line
          </Button>
        </>
      )}
    </SlideOver>
  );
}
