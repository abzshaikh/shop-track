import { Box, ButtonBase, Typography } from "@mui/material";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { Link as RouterLink } from "react-router-dom";
import { format, parseISO } from "date-fns";
import type { Currency, ShoppingTrip } from "../../types";
import { formatCurrency, pluralise } from "../../lib/currency";
import { TABULAR } from "../../contexts/ThemeModeContext";

/** One trip as a full-width link: day first, then the shop, then the amount. */
export default function TripRow({ trip, currency }: { trip: ShoppingTrip; currency: Currency }) {
  const date = parseISO(trip.shoppingDate);
  return (
    <ButtonBase
      component={RouterLink}
      to={`/history/${trip.id}`}
      sx={{ width: "100%", justifyContent: "flex-start", textAlign: "left", gap: 2, px: { xs: 2, sm: 3 }, py: 1.5, minHeight: 64, borderTop: 1, borderColor: "divider", "&:hover": { bgcolor: "action.hover" }, "&:focus-visible": { outlineOffset: -2 } }}
    >
      <Box component="time" dateTime={trip.shoppingDate} sx={{ width: 56, flexShrink: 0, whiteSpace: "nowrap" }}>
        <Typography component="span" sx={{ display: "block", fontWeight: 600, lineHeight: 1.2, ...TABULAR }}>
          {format(date, "d MMM")}
        </Typography>
        <Typography component="span" variant="caption" color="text.secondary">
          {format(date, "yyyy")}
        </Typography>
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" noWrap sx={{ display: "block", fontWeight: 500 }}>
          {trip.storeName}
        </Typography>
        <Typography component="span" variant="body2" color="text.secondary" noWrap sx={{ display: "block" }}>
          {trip.title}, {pluralise(trip.items.length, "item")}
        </Typography>
      </Box>
      <Typography component="span" sx={{ fontWeight: 500, flexShrink: 0, ...TABULAR }}>
        {formatCurrency(trip.grandTotal, currency)}
      </Typography>
      <ChevronRightIcon sx={{ fontSize: 20, color: "text.secondary", flexShrink: 0 }} />
    </ButtonBase>
  );
}
