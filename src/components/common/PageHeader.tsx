import { useEffect, type ReactNode } from "react";
import { Box, Typography, type Theme } from "@mui/material";
import { OnCover } from "../../contexts/ThemeModeContext";

/**
 * Paints the black frame edge to edge behind a header. It is a backdrop
 * only: it hangs below the header so the first card overlaps it, but it never
 * covers anything that can be clicked (main is the stacking context).
 */
export const coverBand = (overlap = true) => ({
  position: "relative" as const,
  "&::before": {
    content: '""',
    position: "absolute",
    zIndex: -1,
    insetInline: 0,
    top: 0,
    bottom: overlap ? { xs: -48, sm: -64 } : 0,
    bgcolor: (t: Theme) => t.palette.cover.bg,
    boxShadow: (t: Theme) => `0 0 0 100vmax ${t.palette.cover.bg}`,
    clipPath: "inset(0 -100vmax)",
  },
  // A gold line finishes the frame's lower edge.
  "&::after": {
    content: '""',
    position: "absolute",
    zIndex: -1,
    insetInline: 0,
    height: 3,
    bottom: overlap ? { xs: -51, sm: -67 } : -3,
    bgcolor: (t: Theme) => t.palette.cover.gold,
    boxShadow: (t: Theme) => `0 0 0 100vmax ${t.palette.cover.gold}`,
    clipPath: "inset(0 -100vmax)",
  },
});

/**
 * Title, one sentence and the page's actions, on the black frame. The
 * page's first card overlaps the frame's lower edge; pass overlap={false}
 * when the page starts with plain text instead.
 */
export default function PageHeader({
  title,
  description,
  action,
  tabTitle,
  breadcrumb,
  overlap = true,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  tabTitle?: string;
  breadcrumb?: ReactNode;
  overlap?: boolean;
}) {
  useEffect(() => {
    document.title = `${tabTitle ?? title} | ShopTrack`;
  }, [title, tabTitle]);

  return (
    <OnCover>
      <Box
        component="header"
        className="no-print"
        sx={{ ...coverBand(overlap), color: "text.primary", pt: { xs: 2, sm: 4 }, pb: overlap ? { xs: 3, sm: 4 } : { xs: 3, sm: 5 }, mb: overlap ? 0 : { xs: 4, sm: 6 } }}
      >
        {breadcrumb && <Box sx={{ mb: 0.5 }}>{breadcrumb}</Box>}
        <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, flexWrap: { sm: "wrap" }, alignItems: { xs: "stretch", sm: "flex-end" }, justifyContent: "space-between", gap: { xs: 2, sm: 3 } }}>
          <Box sx={{ minWidth: 0, flex: { sm: "1 1 320px" } }}>
            <Typography variant="h1" sx={{ overflowWrap: "anywhere" }}>
              {title}
            </Typography>
            {description && (
              <Typography color="text.secondary" sx={{ mt: 1, maxWidth: "65ch", overflowWrap: "anywhere" }}>
                {description}
              </Typography>
            )}
          </Box>
          {action && <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 1, flexShrink: 0, "& > .MuiButton-root": { flexGrow: { xs: 1, sm: 0 } } }}>{action}</Box>}
        </Box>
      </Box>
    </OnCover>
  );
}
