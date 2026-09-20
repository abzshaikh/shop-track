import { Box, CircularProgress, Skeleton, Typography } from "@mui/material";
import Stack from "./Stack";
import { motion, useReducedMotion } from "framer-motion";

export function FullPageLoader({ label = "Loading…" }: { label?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <Box
      component={motion.div}
      initial={reduceMotion ? undefined : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      sx={{
        minHeight: "60vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
      }}
    >
      <CircularProgress size={32} thickness={4} />
      <Typography color="text.secondary" variant="body2">
        {label}
      </Typography>
    </Box>
  );
}

export function CardListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <Stack spacing={2}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} variant="rounded" height={72} sx={{ borderRadius: 3 }} />
      ))}
    </Stack>
  );
}

export function StatCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Stack direction="row" flexWrap="wrap" gap={2}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} variant="rounded" width={220} height={110} sx={{ borderRadius: 4, flex: { xs: "1 1 100%", sm: "1 1 220px" } }} />
      ))}
    </Stack>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <Stack spacing={1}>
      {Array.from({ length: rows }).map((_, r) => (
        <Stack key={r} direction="row" spacing={2}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} variant="rounded" height={36} sx={{ borderRadius: 2, flex: 1 }} />
          ))}
        </Stack>
      ))}
    </Stack>
  );
}
