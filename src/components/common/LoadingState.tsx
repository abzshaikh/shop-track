import { Box, Card, LinearProgress, Skeleton } from "@mui/material";
import { OnCover } from "../../contexts/ThemeModeContext";
import { BrandMark } from "./Brand";
import { coverBand } from "./PageHeader";

/** App start-up only, before we know who is signed in. */
export function StartUp() {
  return (
    <Box role="status" aria-label="Opening ShopTrack" className="loader-delay" sx={{ minHeight: "100vh", display: "grid", placeContent: "center", justifyItems: "center", gap: 2 }}>
      <BrandMark size={48} />
      <LinearProgress sx={{ width: 96 }} />
    </Box>
  );
}

function HeaderSkeleton() {
  return (
    <OnCover>
      <Box
        sx={{ ...coverBand(), pt: { xs: 2, sm: 4 }, pb: { xs: 3, sm: 4 } }}
      >
        <Skeleton variant="rounded" height={36} sx={{ width: "min(280px, 70%)" }} />
        <Skeleton variant="rounded" height={20} sx={{ width: "min(420px, 90%)", mt: 1.5 }} />
      </Box>
    </OnCover>
  );
}

/** Rows inside a list frame, matching the real row height. */
export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Box role="status" aria-label="Loading" className="loader-delay">
      {Array.from({ length: rows }, (_, i) => (
        <Box key={i} sx={{ display: "flex", gap: 3, alignItems: "center", px: 2, height: 56, borderTop: i ? 1 : 0, borderColor: "divider" }}>
          <Skeleton variant="rounded" height={16} sx={{ flex: 2 }} />
          <Skeleton variant="rounded" height={16} sx={{ flex: 3, display: { xs: "none", sm: "block" } }} />
          <Skeleton variant="rounded" height={16} sx={{ flex: 1 }} />
        </Box>
      ))}
    </Box>
  );
}

/** Shown while a page's code or its record is loading. */
export function PageSkeleton() {
  return (
    <Box role="status" aria-label="Loading page">
      <HeaderSkeleton />
      <Card>
        <RowsSkeleton />
      </Card>
    </Box>
  );
}

export function DashboardSkeleton() {
  return (
    <Box role="status" aria-label="Loading dashboard">
      <HeaderSkeleton />
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0,1fr)", lg: "minmax(0, 5fr) minmax(0, 7fr)" } }}>
        <Card sx={{ height: 440 }} />
        <Box sx={{ display: "grid", gap: 3, alignContent: "start" }}>
          <Card sx={{ height: 280 }} />
          <Card sx={{ height: 136 }} />
        </Box>
      </Box>
    </Box>
  );
}
