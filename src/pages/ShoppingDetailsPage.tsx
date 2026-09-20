import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Box, Button, Card, CardContent, Chip, Divider, IconButton, Menu, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import Stack from "../components/common/Stack";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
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
import { formatCurrency } from "../lib/currency";
import { getFriendlyErrorMessage } from "../lib/errors";
import { exportTripToCsv, exportTripToPdf } from "../lib/exportBill";
import ConfirmDialog from "../components/common/ConfirmDialog";
import { FullPageLoader } from "../components/common/LoadingState";
import { Reveal } from "../components/common/Motion";

export default function ShoppingDetailsPage() {
  const { tripId } = useParams();
  const { user, profile } = useAuth();
  const { trips, refreshTrips } = useShoppingData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const currency = profile?.currency || "INR";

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

  const handleDelete = async () => {
    if (!user || !trip) return;
    setDeleting(true);
    try {
      await tripsService.deleteTrip(user.uid, trip.id);
      await refreshTrips();
      showToast("Shopping trip deleted");
      navigate("/history");
    } catch (e) {
      showToast(getFriendlyErrorMessage(e, "Unable to delete this trip."), "error");
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (loading) return <FullPageLoader label="Loading shopping bill…" />;
  if (notFound || !trip) {
    return (
      <Box sx={{ textAlign: "center", py: 8 }}>
        <Typography variant="h6">Shopping trip not found</Typography>
        <Button sx={{ mt: 2 }} variant="contained" onClick={() => navigate("/history")}>
          Back to History
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: "auto" }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }} className="no-print">
        <IconButton onClick={() => navigate("/history")}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={700} sx={{ flexGrow: 1 }}>
          Shopping Details
        </Typography>
      </Stack>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }} className="no-print">
        <Button variant="outlined" startIcon={<EditOutlinedIcon />} onClick={() => navigate(`/shopping/${trip.id}/edit`)}>
          Edit
        </Button>
        <Button variant="outlined" startIcon={<ContentCopyIcon />} onClick={() => navigate(`/shopping/${trip.id}/duplicate`)}>
          Duplicate
        </Button>
        <Button variant="outlined" startIcon={<PrintOutlinedIcon />} onClick={() => window.print()}>
          Print
        </Button>
        <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={(e) => setExportAnchor(e.currentTarget)}>
          Export
        </Button>
        <Menu anchorEl={exportAnchor} open={Boolean(exportAnchor)} onClose={() => setExportAnchor(null)}>
          <MenuItem
            onClick={() => {
              exportTripToCsv(trip);
              setExportAnchor(null);
            }}
          >
            Export as CSV
          </MenuItem>
          <MenuItem
            onClick={() => {
              exportTripToPdf(trip, currency);
              setExportAnchor(null);
            }}
          >
            Export as PDF
          </MenuItem>
        </Menu>
        <Button variant="outlined" color="error" startIcon={<DeleteOutlineIcon />} onClick={() => setDeleteOpen(true)} sx={{ ml: { sm: "auto" } }}>
          Delete
        </Button>
      </Stack>

      <Reveal delay={0.05}>
      <Card variant="outlined" className="print-area">
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap">
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {trip.title}
              </Typography>
              <Typography color="text.secondary">{trip.storeName}</Typography>
            </Box>
            <Typography color="text.secondary">{format(parseISO(trip.shoppingDate), "d MMMM yyyy")}</Typography>
          </Stack>

          <Divider sx={{ my: 2 }} />

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Item</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell>Unit</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {trip.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      {item.itemName}
                      {item.notes && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          {item.notes}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={item.category} />
                    </TableCell>
                    <TableCell align="right">{item.quantity}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell align="right">{formatCurrency(item.unitPrice, currency)}</TableCell>
                    <TableCell align="right">{formatCurrency(item.total, currency)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Divider sx={{ my: 2 }} />

          <Stack spacing={0.75} sx={{ maxWidth: 320, ml: "auto" }}>
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">Subtotal</Typography>
              <Typography>{formatCurrency(trip.subtotal, currency)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">Discount</Typography>
              <Typography>- {formatCurrency(trip.discountAmount, currency)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">Tax</Typography>
              <Typography>+ {formatCurrency(trip.taxAmount, currency)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">Other Charges</Typography>
              <Typography>+ {formatCurrency(trip.otherCharges, currency)}</Typography>
            </Stack>
            <Divider />
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="h6">Grand Total</Typography>
              <Typography variant="h6" fontWeight={700} color="primary.main">
                {formatCurrency(trip.grandTotal, currency)}
              </Typography>
            </Stack>
          </Stack>

          {trip.notes && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography variant="body2" color="text.secondary">
                Notes: {trip.notes}
              </Typography>
            </>
          )}
        </CardContent>
      </Card>
      </Reveal>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete shopping trip?"
        message="Are you sure you want to delete this shopping trip? This action cannot be undone."
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </Box>
  );
}
