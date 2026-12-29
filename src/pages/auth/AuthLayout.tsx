import { useEffect, type ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { Brand } from "../../components/common/Brand";
import { Receipt, ReceiptRule } from "../../components/common/Receipt";

export default function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} | ShopTrack`;
  }, [title]);
  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        px: 2,
        py: { xs: 4, sm: 6 },
        bgcolor: (t) => t.palette.cover.bg,
      }}
    >
      <Brand color="#fff" />
      <Receipt edge={false} feed sx={{ width: "100%", maxWidth: 440 }}>
        <Typography variant="h1" sx={{ fontSize: "1.625rem" }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {subtitle}
          </Typography>
        )}
        <ReceiptRule />
        {children}
      </Receipt>
    </Box>
  );
}
