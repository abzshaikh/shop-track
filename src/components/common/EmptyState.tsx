import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";

/** Says what belongs here, why it's worth having, and offers the next step. Sits inside the page's own frame. */
export default function EmptyState({ title, description, action, isPageTitle = false }: { title: string; description: string; action?: ReactNode; isPageTitle?: boolean }) {
  return (
    <Box sx={{ px: 3, py: { xs: 6, sm: 8 }, textAlign: "center" }}>
      <Typography variant="h2" component={isPageTitle ? "h1" : "h2"}>{title}</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mx: "auto", maxWidth: "46ch" }}>
        {description}
      </Typography>
      {action && <Box sx={{ mt: 3, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1 }}>{action}</Box>}
    </Box>
  );
}
