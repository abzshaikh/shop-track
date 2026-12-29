import { Box, Typography, useTheme } from "@mui/material";
import { WIDE } from "../../contexts/ThemeModeContext";

/** A small torn bill on a gold tile. Same drawing as the favicon. */
export function BrandMark({ size = 32 }: { size?: number }) {
  const { cover } = useTheme().palette;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden focusable="false" style={{ flexShrink: 0, display: "block" }}>
      <rect width="32" height="32" rx="7" fill={cover.gold} />
      <path d="M9 6h14v19l-2.33-2.4L18.33 25 16 22.6 13.67 25l-2.34-2.4L9 25z" fill={cover.bg} />
      <path d="M12 10.5h8M12 14h8M12 18h8" stroke={cover.gold} strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ color = "inherit" }: { color?: string }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, color }}>
      <BrandMark />
      <Typography component="span" sx={{ fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.2, ...WIDE }}>
        ShopTrack
      </Typography>
    </Box>
  );
}
