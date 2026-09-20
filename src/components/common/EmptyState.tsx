import { Box, Typography, Button } from "@mui/material";
import Stack from "./Stack";
import { motion, useReducedMotion } from "framer-motion";
import { alpha } from "@mui/material/styles";
import type { ComponentType } from "react";
import type { SvgIconProps } from "@mui/material";

interface EmptyStateProps {
  icon: ComponentType<SvgIconProps>;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  const reduceMotion = useReducedMotion();
  return (
    <Box
      component={motion.div}
      initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      sx={{ textAlign: "center", py: 8, px: 2 }}
    >
      <Stack alignItems="center" spacing={1.5}>
        <Box
          component={reduceMotion ? "div" : motion.div}
          animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
          transition={reduceMotion ? undefined : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          sx={{
            width: 68,
            height: 68,
            borderRadius: "50%",
            background: (theme) =>
              `linear-gradient(135deg, ${alpha(theme.palette.primary.main, theme.palette.mode === "light" ? 0.14 : 0.24)}, ${alpha(
                theme.palette.primary.main,
                theme.palette.mode === "light" ? 0.04 : 0.1
              )})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "primary.main",
          }}
        >
          <Icon fontSize="large" />
        </Box>
        <Typography variant="h6" fontWeight={700}>
          {title}
        </Typography>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
            {description}
          </Typography>
        )}
        {actionLabel && onAction && (
          <Button variant="contained" onClick={onAction} sx={{ mt: 1 }}>
            {actionLabel}
          </Button>
        )}
      </Stack>
    </Box>
  );
}
