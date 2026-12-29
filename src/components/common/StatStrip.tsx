import type { ReactNode } from "react";
import { Box, Card, Typography } from "@mui/material";
import { WIDE } from "../../contexts/ThemeModeContext";

export interface Stat {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}

/** Up to five figures in one frame, split by hairlines instead of separate cards. */
export default function StatStrip({ stats }: { stats: Stat[] }) {
  return (
    <Card sx={{ containerType: "inline-size" }}>
      <Box
        component="dl"
        sx={{
          m: 0,
          display: "grid",
          gap: "1px",
          bgcolor: "divider",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          "@container (min-width: 800px)": { gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` },
          "@container (max-width: 799.98px)": { "& > :last-child:nth-of-type(odd)": { gridColumn: "1 / -1" } },
        }}
      >
        {stats.map((s) => (
          <Box key={s.label} sx={{ bgcolor: "background.paper", px: 2, py: 2, minWidth: 0 }}>
            <Typography component="dt" variant="body2" color="text.secondary">
              {s.label}
            </Typography>
            <Typography component="dd" sx={{ m: 0, mt: 0.5, fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.25, overflowWrap: "anywhere", ...WIDE }}>
              {s.value}
            </Typography>
            {s.note && (
              <Typography component="dd" variant="body2" color="text.secondary" sx={{ m: 0, mt: 0.5 }}>
                {s.note}
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    </Card>
  );
}
