import { useEffect, useMemo, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { formatNumber } from "../../lib/currency";

export function usePages<T>(rows: T[], size = 20) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  useEffect(() => {
    if (page > pages - 1) setPage(pages - 1);
  }, [page, pages]);
  const visible = useMemo(() => rows.slice(page * size, page * size + size), [rows, page, size]);
  return { visible, page, pages, setPage, from: rows.length ? page * size + 1 : 0, to: Math.min(rows.length, (page + 1) * size), total: rows.length };
}

/** Always visible, even with one page, so the list's size is never a guess. */
export default function Pager({ page, pages, from, to, total, noun, setPage }: Omit<ReturnType<typeof usePages>, "visible"> & { noun: string }) {
  return (
    <Box component="nav" aria-label={`${noun} pages`} sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1, pl: 2, pr: 1, py: 1, borderTop: 1, borderColor: "divider" }}>
      <Typography variant="body2" color="text.secondary" aria-live="polite">
        {total === 0 ? `No ${noun}` : `${formatNumber(from)} to ${formatNumber(to)} of ${formatNumber(total)} ${noun}`}
      </Typography>
      <Box sx={{ display: "flex" }}>
        <Button size="small" disabled={page === 0} onClick={() => setPage(page - 1)}>
          Show previous
        </Button>
        <Button size="small" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
          Show next
        </Button>
      </Box>
    </Box>
  );
}
