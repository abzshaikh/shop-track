import type { ReactNode } from "react";
import { Box, Paper, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { motion, useReducedMotion } from "framer-motion";
import Stack from "../../components/common/Stack";
import ShoppingBasketIcon from "@mui/icons-material/ShoppingBasket";

export default function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        bgcolor: "background.default",
        p: 2,
      }}
    >
      {/* Ambient decorative gradients — purely aesthetic, sit behind everything and never intercept clicks. */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: (t) =>
            `radial-gradient(circle at 15% 20%, ${alpha(t.palette.primary.main, t.palette.mode === "light" ? 0.14 : 0.22)}, transparent 45%), radial-gradient(circle at 85% 80%, ${alpha(
              t.palette.secondary.main,
              t.palette.mode === "light" ? 0.12 : 0.18
            )}, transparent 45%)`,
        }}
      />

      <Box
        component={motion.div}
        initial={reduceMotion ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        sx={{ position: "relative", width: "100%", maxWidth: 420 }}
      >
        <Paper
          variant="outlined"
          sx={{
            width: "100%",
            p: { xs: 3, sm: 4 },
            boxShadow: (t) => (t.palette.mode === "light" ? "0 24px 64px rgba(15,30,24,0.08)" : "0 24px 64px rgba(0,0,0,0.5)"),
          }}
        >
          <Stack spacing={0.5} alignItems="center" sx={{ mb: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: (t) => `linear-gradient(135deg, ${t.palette.primary.main}, ${t.palette.primary.dark})`,
                  color: (t) => t.palette.primary.contrastText,
                  boxShadow: (t) => `0 8px 20px ${alpha(t.palette.primary.main, 0.35)}`,
                }}
              >
                <ShoppingBasketIcon fontSize="small" />
              </Box>
              <Typography variant="h5" fontWeight={800} sx={{ letterSpacing: "-0.01em" }}>
                ShopTrack
              </Typography>
            </Stack>
            <Typography variant="h6" fontWeight={700} sx={{ mt: 1 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary" textAlign="center">
                {subtitle}
              </Typography>
            )}
          </Stack>
          {children}
        </Paper>
      </Box>
    </Box>
  );
}
