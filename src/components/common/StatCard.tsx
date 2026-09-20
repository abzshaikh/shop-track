import { Card, CardContent, Typography, Box, type SvgIconProps } from "@mui/material";
import Stack from "./Stack";
import { alpha } from "@mui/material/styles";
import type { ComponentType } from "react";
import { AnimatedNumber, HoverLift } from "./Motion";

interface StatCardProps {
  label: string;
  value: string;
  /** Raw numeric value backing `value` — when given along with `format`, the
   * displayed number counts up on mount/change instead of just appearing. */
  raw?: number;
  format?: (v: number) => string;
  subtext?: string;
  icon: ComponentType<SvgIconProps>;
  color?: "primary" | "secondary" | "success" | "warning" | "error" | "info";
}

export default function StatCard({ label, value, raw, format, subtext, icon: Icon, color = "primary" }: StatCardProps) {
  return (
    <HoverLift sx={{ height: "100%" }}>
      <Card
        variant="outlined"
        sx={{
          height: "100%",
          "&:hover": {
            borderColor: (theme) => alpha(theme.palette[color].main, 0.35),
            boxShadow: (theme) => `0 12px 28px ${alpha(theme.palette[color].main, theme.palette.mode === "light" ? 0.12 : 0.22)}`,
          },
        }}
      >
        <CardContent>
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom sx={{ fontWeight: 500 }}>
                {label}
              </Typography>
              <Typography variant="h5" fontWeight={800} sx={{ wordBreak: "break-word", letterSpacing: "-0.01em" }}>
                {raw !== undefined && format ? <AnimatedNumber value={raw} format={format} /> : value}
              </Typography>
              {subtext && (
                <Typography variant="caption" color="text.secondary">
                  {subtext}
                </Typography>
              )}
            </Box>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: (theme) =>
                  `linear-gradient(135deg, ${alpha(theme.palette[color].main, theme.palette.mode === "light" ? 0.16 : 0.28)}, ${alpha(
                    theme.palette[color].main,
                    theme.palette.mode === "light" ? 0.06 : 0.14
                  )})`,
                color: (theme) => theme.palette[color].main,
                flexShrink: 0,
              }}
            >
              <Icon fontSize="small" />
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </HoverLift>
  );
}
