// The three marks the app needs, in plain HTML: columns over time, ranked
// bars, and a budget meter. Neutral bars throughout; gold marks the current month.
import { Fragment } from "react";
import { Box, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import type { NamedAmount } from "../../lib/bill";
import { formatAxisAmount, formatCurrency } from "../../lib/currency";
import type { Currency } from "../../types";
import { TABULAR } from "../../contexts/ThemeModeContext";

function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 3;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? 10 * mag;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

export interface Column {
  /** Short axis label */
  label: string;
  /** Full name for the tooltip and the table */
  name: string;
  amount: number;
  current?: boolean;
}

export function ColumnChart({ data, currency, height = 208, caption }: { data: Column[]; currency: Currency; height?: number | "fill"; caption: string }) {
  const max = Math.max(0, ...data.map((d) => d.amount));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const peak = data.reduce((p, d, i) => (d.amount > (data[p]?.amount ?? -1) ? i : p), 0);
  const fill = height === "fill";
  const plot = fill ? "auto" : height;
  // Skip axis labels on narrow screens when there are many columns.
  const skip = data.length > 8 ? 2 : 1;

  return (
    <Box sx={fill ? { flex: 1, display: "flex", flexDirection: "column" } : undefined}>
      <Box aria-hidden sx={{ display: "flex", gap: 1.5, pt: 2.5, flex: fill ? 1 : undefined }}>
        <Box sx={{ position: "relative", width: 44, height: plot, mb: fill ? "25px" : 0, flexShrink: 0 }}>
          {ticks.map((v) => (
            <Typography key={v} variant="caption" color="text.secondary" sx={{ position: "absolute", right: 0, bottom: `${(v / top) * 100}%`, transform: "translateY(50%)", whiteSpace: "nowrap", ...TABULAR }}>
              {formatAxisAmount(v, currency)}
            </Typography>
          ))}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <Box sx={{ position: "relative", height: plot, flex: fill ? 1 : undefined, minHeight: fill ? 208 : undefined }}>
            {ticks.map((v) => (
              <Box key={v} sx={{ position: "absolute", left: 0, right: 0, bottom: `${(v / top) * 100}%`, borderTop: 1, borderColor: v === 0 ? "borderStrong" : "divider" }} />
            ))}
            <Box sx={{ position: "absolute", inset: 0, display: "flex" }}>
              {data.map((d, i) => (
                <Tooltip key={d.name} title={`${d.name}: ${formatCurrency(d.amount, currency)}`} placement="top" followCursor>
                  <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", height: "100%", "&:hover > .col": { opacity: 0.8 } }}>
                    {(i === peak || d.current) && d.amount > 0 && (
                      <Typography variant="caption" sx={{ mb: 0.25, whiteSpace: "nowrap", display: { xs: i === peak ? "block" : "none", sm: "block" }, ...TABULAR }}>
                        {formatAxisAmount(d.amount, currency)}
                      </Typography>
                    )}
                    <Box
                      className="col"
                      sx={{
                        width: "62%",
                        maxWidth: 24,
                        height: `${(d.amount / top) * 100}%`,
                        minHeight: d.amount > 0 ? 2 : 0,
                        flexShrink: 0,
                        borderRadius: "4px 4px 0 0",
                        bgcolor: d.current ? "secondary.main" : (t) => t.palette.bar,
                      }}
                    />
                  </Box>
                </Tooltip>
              ))}
            </Box>
          </Box>
          <Box sx={{ display: "flex", mt: 1 }}>
            {data.map((d, i) => (
              <Typography
                key={d.name}
                variant="caption"
                color={d.current ? "text.primary" : "text.secondary"}
                sx={{ flex: 1, minWidth: 0, textAlign: "center", whiteSpace: "nowrap", visibility: { xs: (data.length - 1 - i) % skip ? "hidden" : "visible", sm: "visible" } }}
              >
                {d.label}
              </Typography>
            ))}
          </Box>
        </Box>
      </Box>
      <table className="visually-hidden">
        <caption>{caption}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.name}>
              <th scope="row" style={{ fontWeight: 400 }}>{d.name}</th>
              <td>{formatCurrency(d.amount, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Box>
  );
}

/** Ranked amounts: name, exact amount, share of the total, and a bar to compare by eye. */
export function RankBars({ data, currency, caption, total }: { data: NamedAmount[]; currency: Currency; caption: string; total?: number }) {
  const max = Math.max(...data.map((d) => d.amount), 0) || 1;
  const sum = total ?? data.reduce((s, d) => s + d.amount, 0);
  return (
    <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", "& th, & td": { p: 0, fontWeight: 400, textAlign: "left" } }}>
      <caption className="visually-hidden">{caption}</caption>
      <tbody>
        {data.map((d, i) => (
          <Fragment key={d.name}>
            <tr>
              <Box component="th" scope="row" sx={{ pt: i ? "16px !important" : 0, overflowWrap: "anywhere" }}>
                {d.name}
              </Box>
              <Box component="td" sx={{ pt: i ? "16px !important" : 0, pl: "16px !important", textAlign: "right !important", whiteSpace: "nowrap", verticalAlign: "bottom", ...TABULAR }}>
                {formatCurrency(d.amount, currency)}
                <Box component="span" sx={{ display: "inline-block", minWidth: 48, color: "text.secondary" }}>
                  {sum > 0 ? `${Math.round((d.amount / sum) * 100)}%` : ""}
                </Box>
              </Box>
            </tr>
            <tr aria-hidden>
              <Box component="td" colSpan={2} sx={{ pt: "4px !important" }}>
                <Box sx={{ height: 8, width: `${(d.amount / max) * 100}%`, minWidth: d.amount > 0 ? 2 : 0, borderRadius: "0 4px 4px 0", bgcolor: (t) => t.palette.bar }} />
              </Box>
            </tr>
          </Fragment>
        ))}
      </tbody>
    </Box>
  );
}

/** How much of the budget is gone. Turns amber at 85% and red once it's over. */
export function BudgetMeter({ spent, budget }: { spent: number; budget: number }) {
  const pct = budget > 0 ? (spent / budget) * 100 : 0;
  const tone = pct > 100 ? "error" : pct >= 85 ? "warning" : "secondary";
  return (
    <Box
      role="meter"
      aria-label="Budget used"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, Math.round(pct))}
      aria-valuetext={`${Math.round(pct)}% used`}
      sx={{ height: 12, borderRadius: "6px", overflow: "hidden", bgcolor: (t) => alpha(t.palette[tone].main, t.palette.mode === "light" ? 0.2 : 0.25) }}
    >
      <Box sx={{ height: "100%", width: `${Math.min(100, pct)}%`, borderRadius: "6px", bgcolor: `${tone}.main` }} />
    </Box>
  );
}
