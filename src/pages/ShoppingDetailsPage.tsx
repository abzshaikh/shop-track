import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { Box, Button, Card, Link, Menu, MenuItem, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import { format, parseISO } from "date-fns";
import { useAuth } from "../contexts/AuthContext";
import { useShoppingData } from "../contexts/DataContext";
import { useToast } from "../contexts/ToastContext";
import * as tripsService from "../services/tripsService";
import type { ShoppingTrip } from "../types";
import { categoryTotals, sumTrips } from "../lib/bill";
import { formatCurrency, pluralise } from "../lib/currency";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import IconAction from "../components/common/IconAction";
import PageHeader from "../components/common/PageHeader";
import { RankBars } from "../components/common/Charts";
import { PageSkeleton } from "../components/common/LoadingState";
import { Receipt, ReceiptLine, ReceiptRule, ReceiptTotal } from "../components/common/Receipt";

export default function ShoppingDetailsPage() {
  const { tripId } = useParams();
  const { user, profile } = useAuth();
  const { trips, refreshTrips } = useShoppingData();
  const { showToast, showError } = useToast();
  const navigate = useNavigate();
  const currency = profile?.currency || "INR";
  const fmt = (v: number) => formatCurrency(v, currency);

  const [trip, setTrip] = useState<ShoppingTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exportAnchor, setExportAnchor] = useState<null | HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!tripId || !user) return;
      setLoading(true);
      setNotFound(false);
      const cached = trips.find((t) => t.id === tripId);
      if (cached) {
        setTrip(cached);
        setLoading(false);
        return;
      }
      try {
        const fetched = await tripsService.getTrip(user.uid, tripId);
        if (cancelled) return;
        if (!fetched) setNotFound(true);
        else setTrip(fetched);
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [tripId, user, trips]);

  const categories = useMemo(() => (trip ? categoryTotals([trip]) : []), [trip]);

  const handleDelete = async () => {
    if (!user || !trip) return;
    setDeleting(true);
    try {
      await tripsService.deleteTrip(user.uid, trip.id);
      navigate("/history");
      showToast("Trip deleted");
      refreshTrips().catch(() => void 0); // the trip is gone either way; the list catches up on the next load
    } catch (e) {
      showError(e, "We couldn't delete this trip, so it's still in your history. Check your connection and try again.");
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  // The PDF library is large, so it loads only when someone exports.
  const exportAs = async (kind: "csv" | "pdf") => {
    setExportAnchor(null);
    if (!trip) return;
    try {
      const m = await import("../lib/exportBill");
      if (kind === "csv") m.exportTripToCsv(trip);
      else m.exportTripToPdf(trip, currency);
    } catch (e) {
      showError(e, "We couldn't create that file. Check your connection and try again.");
    }
  };

  if (loading) return <PageSkeleton />;
  if (notFound || !trip) {
    return (
      <>
        <PageHeader title="Trip not found" />
        <Card>
          <EmptyState
            title="This trip isn't here"
            description="It may have been deleted, or the link is out of date. Your other trips are in shopping history."
            action={
              <Button component={RouterLink} to="/history" variant="contained">
                View shopping history
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  const others = trips.filter((t) => t.id !== trip.id);
  const average = others.length ? sumTrips(others) / others.length : 0;
  const difference = trip.grandTotal - average;
  const date = format(parseISO(trip.shoppingDate), "d MMMM yyyy");

  return (
    <>
      <PageHeader
          breadcrumb={
            <Box component="nav" aria-label="Breadcrumb">
              <Link component={RouterLink} to="/history" sx={{ display: "inline-block", py: 1.25 }}>
                Shopping history
              </Link>
            </Box>
          }
          title={trip.title}
          description={`${trip.storeName}, ${date}`}
          action={
            <>
              <IconAction label="Duplicate trip" icon={ContentCopyIcon} onClick={() => navigate(`/shopping/${trip.id}/duplicate`)} />
              <IconAction label="Print bill" icon={PrintOutlinedIcon} onClick={() => window.print()} />
              <IconAction label="Export bill" icon={FileDownloadOutlinedIcon} expanded={Boolean(exportAnchor)} onClick={(e) => setExportAnchor(e.currentTarget)} />
              <Menu anchorEl={exportAnchor} open={Boolean(exportAnchor)} onClose={() => setExportAnchor(null)}>
                <MenuItem onClick={() => exportAs("csv")}>Export as CSV</MenuItem>
                <MenuItem onClick={() => exportAs("pdf")}>Export as PDF</MenuItem>
              </Menu>
              <Button variant="outlined" color="error" startIcon={<DeleteOutlineIcon />} onClick={() => setDeleteOpen(true)}>
                Delete trip
              </Button>
              <Button variant="contained" startIcon={<EditOutlinedIcon />} component={RouterLink} to={`/shopping/${trip.id}/edit`}>
                Edit trip
              </Button>
            </>
          }
        />

      <Box sx={{ display: "grid", gap: 3, alignItems: "start", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 7fr) minmax(0, 5fr)" }, "@media print": { display: "block" } }}>
        <Receipt label={`Bill from ${trip.storeName}`}>
          <Typography variant="h2" sx={{ fontSize: "1.5rem", overflowWrap: "anywhere" }}>
            {trip.storeName}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {date}, {pluralise(trip.items.length, "item")}
          </Typography>
          <Typography sx={{ display: "none", "@media print": { display: "block" } }}>{trip.title}</Typography>
          <ReceiptRule />
          {trip.items.map((item) => (
            <ReceiptLine
              key={item.id}
              label={item.itemName}
              amount={fmt(item.total)}
              detail={
                <>
                  {item.quantity} {item.unit} at {fmt(item.unitPrice)}, {item.category}
                  {item.notes && <Box component="span" sx={{ display: "block" }}>{item.notes}</Box>}
                </>
              }
            />
          ))}
          <ReceiptRule />
          <ReceiptLine muted label="Items" amount={fmt(trip.subtotal)} />
          {trip.discountAmount > 0 && <ReceiptLine muted label={trip.discountType === "percentage" ? `Discount at ${trip.discountValue}%` : "Discount"} amount={`−${fmt(trip.discountAmount)}`} />}
          {trip.taxAmount > 0 && <ReceiptLine muted label={`Tax at ${trip.taxPercentage}%`} amount={fmt(trip.taxAmount)} />}
          {trip.otherCharges > 0 && <ReceiptLine muted label="Other charges" amount={fmt(trip.otherCharges)} />}
          <ReceiptRule />
          <ReceiptTotal amount={fmt(trip.grandTotal)} />
          {trip.notes && <Typography sx={{ display: "none", mt: 2, whiteSpace: "pre-wrap", "@media print": { display: "block" } }}>Notes: {trip.notes}</Typography>}
        </Receipt>

        <Box className="no-print" sx={{ display: "grid", gap: 3 }}>
          <Card sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography variant="h2" sx={{ mb: 2 }}>
              Where the money went
            </Typography>
            <RankBars data={categories} currency={currency} caption="Spending on this trip by category" />
          </Card>
          {others.length > 0 && Math.abs(difference) >= 1 && (
            <Card sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="h2">Compared with your other trips</Typography>
              <Typography sx={{ mt: 1 }}>
                {fmt(Math.abs(difference))} {difference > 0 ? "more" : "less"} than your average of {fmt(average)}.
              </Typography>
            </Card>
          )}
          {trip.notes && (
            <Card sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="h2">Notes</Typography>
              <Typography sx={{ mt: 1, whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxWidth: "65ch" }}>{trip.notes}</Typography>
            </Card>
          )}
        </Box>
      </Box>

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete "${trip.title}"?`}
        message={`This removes the ${fmt(trip.grandTotal)} trip to ${trip.storeName} on ${date} from your history and reports. It can't be undone.`}
        confirmLabel="Delete trip"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </>
  );
}
