// The bill. ShopTrack's one signature element: this month on the dashboard,
// the running total while shopping, a saved trip, and the sign-in card.
import type { ReactNode } from "react";
import { Box, Typography, type SxProps, type Theme } from "@mui/material";
import { TABULAR, WIDE } from "../../contexts/ThemeModeContext";

const TOOTH = 7;
// Torn lower edge: a row of triangles cut out of the paper with a mask.
const tear = `conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / ${TOOTH * 2}px 100%`;

/** `edge` draws the 1px outline (a border can't follow the torn edge). */
export function Receipt({ children, edge = true, feed = false, sx, label }: { children: ReactNode; edge?: boolean; feed?: boolean; sx?: SxProps<Theme>; label?: string }) {
  return (
    <Box
      component="section"
      aria-label={label}
      className={feed ? "bill-feed" : undefined}
      sx={[
        {
          bgcolor: edge ? (t) => `color-mix(in srgb, ${t.palette.text.primary} 17%, ${t.palette.background.paper})` : "background.paper",
          p: edge ? "1px" : 0,
          borderRadius: "12px 12px 0 0",
          mask: tear,
          WebkitMask: tear,
          "@media print": { mask: "none", WebkitMask: "none", bgcolor: "transparent", p: 0, "& *": { color: "#000 !important", backgroundColor: "transparent !important", borderColor: "#888 !important" } },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        sx={{
          bgcolor: "background.paper",
          borderRadius: "11px 11px 0 0",
          mask: tear,
          WebkitMask: tear,
          px: { xs: 2.5, sm: 4 },
          pt: { xs: 3, sm: 4 },
          pb: { xs: 4, sm: 5 },
          height: "100%",
          boxSizing: "border-box",
          "@media print": { mask: "none", WebkitMask: "none", p: 0 },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

/** Label, dotted leader, amount. */
export function ReceiptLine({ label, detail, amount, muted = false, className }: { label: ReactNode; detail?: ReactNode; amount: ReactNode; muted?: boolean; className?: string }) {
  return (
    <Box className={className} sx={{ py: 0.75, color: muted ? "text.secondary" : "text.primary" }}>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
        <Box component="span" sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
          {label}
        </Box>
        <Box component="span" aria-hidden sx={{ flex: 1, minWidth: 16, borderBottom: "1.5px dotted", borderColor: (t) => t.palette.borderStrong }} />
        <Box component="span" sx={{ flexShrink: 0, ...TABULAR }}>
          {amount}
        </Box>
      </Box>
      {detail && (
        <Typography variant="body2" color="text.secondary" sx={TABULAR}>
          {detail}
        </Typography>
      )}
    </Box>
  );
}

export function ReceiptRule() {
  return <Box role="presentation" sx={{ my: 2, borderTop: "1.5px dashed", borderColor: (t) => t.palette.borderStrong }} />;
}

export function ReceiptTotal({ label = "Total", amount, large = true }: { label?: string; amount: ReactNode; large?: boolean }) {
  return (
    <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", columnGap: 2 }}>
      <Typography component="span" sx={{ fontSize: "1.25rem", fontWeight: 600, ...WIDE }}>
        {label}
      </Typography>
      <Typography component="span" variant={large ? "h4" : "h6"} sx={{ fontSize: large ? { xs: "2rem", sm: "2.5rem" } : undefined }}>
        {amount}
      </Typography>
    </Box>
  );
}
