import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format, parseISO } from "date-fns";
import type { ShoppingTrip } from "../types";
import { formatCurrency } from "./currency";
import type { Currency } from "../types";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function exportTripToCsv(trip: ShoppingTrip) {
  const rows: (string | number)[][] = [
    ["Shopping Bill"],
    ["Store", trip.storeName],
    ["Title", trip.title],
    ["Date", trip.shoppingDate],
    [],
    ["Item", "Category", "Quantity", "Unit", "Unit Price", "Total", "Notes"],
    ...trip.items.map((it) => [it.itemName, it.category, it.quantity, it.unit, it.unitPrice, it.total, it.notes || ""]),
    [],
    ["Subtotal", "", "", "", "", trip.subtotal],
    ["Discount", "", "", "", "", trip.discountAmount],
    ["Tax", "", "", "", "", trip.taxAmount],
    ["Other Charges", "", "", "", "", trip.otherCharges],
    ["Grand Total", "", "", "", "", trip.grandTotal],
  ];
  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `shopping-bill-${trip.shoppingDate}-${trip.storeName || "trip"}.csv`.replace(/\s+/g, "-"));
}

export function exportTripToPdf(trip: ShoppingTrip, currency: Currency = "INR") {
  const doc = new jsPDF();
  const marginX = 14;
  let y = 18;

  doc.setFontSize(16);
  doc.text("SHOPPING BILL", marginX, y);
  y += 8;
  doc.setFontSize(10);
  doc.text(`Store: ${trip.storeName}`, marginX, y);
  y += 5;
  doc.text(`Title: ${trip.title}`, marginX, y);
  y += 5;
  doc.text(`Date: ${format(parseISO(trip.shoppingDate), "d MMMM yyyy")}`, marginX, y);
  y += 4;

  autoTable(doc, {
    startY: y + 4,
    head: [["Item", "Category", "Qty", "Unit", "Unit Price", "Total"]],
    body: trip.items.map((it) => [
      it.itemName,
      it.category,
      String(it.quantity),
      it.unit,
      formatCurrency(it.unitPrice, currency),
      formatCurrency(it.total, currency),
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [46, 125, 91] },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable?.finalY || y + 20;
  let sy = finalY + 8;
  const summaryRows: [string, string][] = [
    ["Subtotal", formatCurrency(trip.subtotal, currency)],
    ["Discount", `- ${formatCurrency(trip.discountAmount, currency)}`],
    ["Tax", `+ ${formatCurrency(trip.taxAmount, currency)}`],
    ["Other Charges", `+ ${formatCurrency(trip.otherCharges, currency)}`],
  ];
  doc.setFontSize(10);
  for (const [label, value] of summaryRows) {
    doc.text(label, 140, sy);
    doc.text(value, 196, sy, { align: "right" });
    sy += 6;
  }
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("GRAND TOTAL", 140, sy + 2);
  doc.text(formatCurrency(trip.grandTotal, currency), 196, sy + 2, { align: "right" });

  if (trip.notes) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Notes: ${trip.notes}`, marginX, sy + 14);
  }

  doc.save(`shopping-bill-${trip.shoppingDate}-${trip.storeName || "trip"}.pdf`.replace(/\s+/g, "-"));
}

export function exportHistoryToCsv(trips: ShoppingTrip[]) {
  const rows: (string | number)[][] = [
    ["Date", "Store", "Title", "Items", "Subtotal", "Discount", "Tax", "Other Charges", "Grand Total"],
    ...trips.map((t) => [t.shoppingDate, t.storeName, t.title, t.items.length, t.subtotal, t.discountAmount, t.taxAmount, t.otherCharges, t.grandTotal]),
  ];
  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, "shopping-history.csv");
}
