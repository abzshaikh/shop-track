import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ThemeProvider, CssBaseline, createTheme, alpha, type PaletteMode, type Theme } from "@mui/material";

interface ThemeModeContextValue {
  mode: PaletteMode;
  toggleMode: () => void;
}

const ThemeModeContext = createContext<ThemeModeContextValue | undefined>(undefined);

const STORAGE_KEY = "shopping-app-theme-mode";

function getInitialMode(): PaletteMode {
  if (typeof window === "undefined") return "light";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    /* storage can be blocked; fall through to the system setting */
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// ---------------------------------------------------------------------------
// "Onyx and gold". Every colour in the app comes from here.
//
//   cover   warm black frame (navigation, page tops, sign-in ground)
//   canvas  the page behind everything
//   paper   cards, tables and the bill
//   accent  anything you can click. Gold on dark surfaces, bronze on white,
//           because bright gold can't be read on white
//   gold    "this month" in charts and the budget meter
//   bar     every other chart bar; neutral, so gold stands out
// ---------------------------------------------------------------------------
export interface CoverTokens {
  bg: string;
  text: string;
  textStrong: string;
  active: string;
  hover: string;
  border: string;
  gold: string;
}

const COVER: CoverTokens = {
  bg: "#17140F",
  text: "#C4BAA5",
  textStrong: "#F8F4EA",
  active: "rgba(255, 255, 255, 0.12)",
  hover: "rgba(255, 255, 255, 0.07)",
  border: "rgba(255, 255, 255, 0.14)",
  gold: "#DDB45C",
};

const dark = {
  cover: COVER,
  canvas: "#0F0D09",
  paper: "#1C1913",
  overlay: "#28241B",
  sunken: "#15130E",
  border: "rgba(246, 241, 228, 0.13)",
  borderStrong: "rgba(246, 241, 228, 0.26)",
  field: "#857C6A",
  ink: "#F6F1E4",
  muted: "#B9AF9A",
  accent: "#E3BE6C",
  accentHover: "#EFD08B",
  onAccent: "#17140F",
  gold: "#E3BE6C",
  bar: "#8C826D",
  leaf: "#7CC8A2",
  amber: "#E5B15C",
  chilli: "#F2958B",
  onStatus: "#17140F",
};

const tokens = {
  light: {
    cover: COVER,
    canvas: "#F4F2ED",
    paper: "#FFFFFF",
    overlay: "#FFFFFF",
    sunken: "#F9F8F4",
    border: "rgba(29, 25, 18, 0.11)",
    borderStrong: "rgba(29, 25, 18, 0.22)",
    field: "#8E8675",
    ink: "#1D1912",
    muted: "#655E50",
    accent: "#7A5810",
    accentHover: "#5E430A",
    onAccent: "#FFFFFF",
    gold: "#B8862B",
    bar: "#3A342A",
    leaf: "#26704F",
    amber: "#875800",
    chilli: "#B42318",
    onStatus: "#FFFFFF",
  },
  dark,
  // Content on the frame uses this set, whichever theme is on.
  cover: { ...dark, canvas: COVER.bg, paper: "#2A251D", ink: COVER.textStrong, muted: COVER.text, accent: COVER.gold, accentHover: "#EAC678" },
};

declare module "@mui/material/styles" {
  interface Palette {
    cover: CoverTokens;
    gold: string;
    bar: string;
    sunken: string;
    overlay: string;
    borderStrong: string;
  }
  interface PaletteOptions {
    cover?: CoverTokens;
    gold?: string;
    bar?: string;
    sunken?: string;
    overlay?: string;
    borderStrong?: string;
  }
}

const FONT_STACK = '"Anek Latin Variable", "Segoe UI", system-ui, sans-serif';
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_IN = "cubic-bezier(0.7, 0, 0.84, 0)";

/** Headings and totals use the font's wider cut; that width is the display style. */
export const WIDE = { fontStretch: "114%" } as const;
/** Figures that have to line up in a column. */
export const TABULAR = { fontVariantNumeric: "tabular-nums" } as const;

function buildShadows(mode: PaletteMode): Theme["shadows"] {
  const overlay = mode === "light" ? "0 4px 24px rgba(20, 16, 28, 0.07)" : "0 8px 32px rgba(0, 0, 0, 0.35)";
  return ["none", ...Array.from({ length: 24 }, () => overlay)] as unknown as Theme["shadows"];
}

function buildTheme(mode: PaletteMode, onCover = false): Theme {
  // On the black frame everything uses the cover set, whichever theme is on.
  const t = onCover ? tokens.cover : tokens[mode];
  const focusRing = { outline: `2px solid ${t.accent}`, outlineOffset: 2 };

  return createTheme({
    // Three layout widths only: phone, tablet (icon rail) and desktop (full menu).
    breakpoints: { values: { xs: 0, sm: 768, md: 1024, lg: 1280, xl: 1536 } },
    palette: {
      mode,
      primary: { main: t.accent, dark: t.accentHover, light: t.accent, contrastText: t.onAccent },
      secondary: { main: t.gold, contrastText: COVER.bg },
      success: { main: t.leaf, contrastText: t.onStatus },
      warning: { main: t.amber, contrastText: t.onStatus },
      error: { main: t.chilli, contrastText: t.onStatus },
      info: { main: t.muted, contrastText: t.onStatus },
      background: { default: t.canvas, paper: t.paper },
      divider: t.border,
      text: { primary: t.ink, secondary: t.muted, disabled: t.muted },
      action: { hover: alpha(t.accent, mode === "light" ? 0.05 : 0.09), selected: alpha(t.accent, mode === "light" ? 0.09 : 0.16) },
      cover: t.cover,
      gold: t.gold,
      bar: t.bar,
      sunken: t.sunken,
      overlay: t.overlay,
      borderStrong: t.borderStrong,
    },
    shape: { borderRadius: 8 },
    shadows: buildShadows(mode),
    typography: {
      fontFamily: FONT_STACK,
      fontWeightRegular: 400,
      fontWeightMedium: 500,
      fontWeightBold: 600,
      h1: { fontSize: "2rem", fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.01em", ...WIDE, "@media (max-width:767.98px)": { fontSize: "1.625rem" } },
      h2: { fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.25, ...WIDE },
      h3: { fontSize: "1rem", fontWeight: 600, lineHeight: 1.25 },
      h4: { fontSize: "2.5rem", fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.01em", ...WIDE },
      h5: { fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.25, ...WIDE },
      h6: { fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.25, ...WIDE },
      subtitle1: { fontSize: "1rem", fontWeight: 500, lineHeight: 1.5 },
      subtitle2: { fontSize: "0.875rem", fontWeight: 500, lineHeight: 1.5 },
      body1: { fontSize: "1rem", lineHeight: 1.55 },
      body2: { fontSize: "0.875rem", lineHeight: 1.5 },
      caption: { fontSize: "0.75rem", lineHeight: 1.4 },
      button: { fontSize: "1rem", fontWeight: 500, lineHeight: 1.5, textTransform: "none" },
    },
    transitions: {
      duration: { shortest: 100, shorter: 150, short: 200, standard: 200, complex: 300, enteringScreen: 200, leavingScreen: 150 },
      easing: { easeOut: EASE_OUT, easeIn: EASE_IN, easeInOut: EASE_OUT, sharp: EASE_IN },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: t.canvas },
          ":focus-visible": focusRing,
          "*": { scrollbarWidth: "thin", scrollbarColor: `${t.borderStrong} transparent` },
        },
      },
      MuiButtonBase: {
        defaultProps: { disableRipple: true },
        styleOverrides: { root: { "&.Mui-focusVisible": focusRing } },
      },
      MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
      MuiCard: {
        defaultProps: { variant: "outlined" },
        styleOverrides: { root: { borderRadius: 12, borderColor: t.border, ...(mode === "dark" ? { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)" } : {}) } },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { minHeight: 44, borderRadius: 8, paddingInline: 20, whiteSpace: "nowrap" },
          text: { paddingInline: 12 },
          sizeSmall: { fontSize: "0.875rem" },
          textPrimary: { "&.Mui-disabled": { color: t.muted } },
          sizeLarge: { minHeight: 48, paddingInline: 24 },
          outlined: { borderColor: t.borderStrong, color: t.ink, "&:hover": { borderColor: t.accent, backgroundColor: alpha(t.accent, 0.05) } },
          outlinedError: { color: t.chilli, borderColor: alpha(t.chilli, 0.5), "&:hover": { borderColor: t.chilli, backgroundColor: alpha(t.chilli, 0.06) } },
          startIcon: { "& > *:nth-of-type(1)": { fontSize: 20 } },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: { width: 44, height: 44, borderRadius: 8, color: t.muted, "&:hover": { color: t.ink, backgroundColor: alpha(t.accent, mode === "light" ? 0.07 : 0.12) } },
        },
      },
      MuiLink: { styleOverrides: { root: { fontWeight: 500, textUnderlineOffset: 3 } } },

      // Labels sit above their field and never move.
      MuiInputLabel: {
        defaultProps: { shrink: true },
        styleOverrides: {
          root: {
            position: "static",
            transform: "none",
            maxWidth: "none",
            marginBottom: 4,
            fontSize: "0.875rem",
            fontWeight: 500,
            lineHeight: 1.5,
            color: t.ink,
            whiteSpace: "normal",
            overflow: "visible",
            pointerEvents: "auto",
            zIndex: "auto",
            "&.Mui-focused, &.Mui-error": { color: t.ink },
            "&.Mui-disabled": { color: t.muted },
          },
          asterisk: { color: t.chilli },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            minHeight: 48,
            backgroundColor: t.paper,
            "& .MuiOutlinedInput-notchedOutline": { top: 0, borderColor: t.field, "& legend": { display: "none" } },
            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: t.ink },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: t.accent, borderWidth: 2 },
            "&.Mui-disabled": { backgroundColor: t.sunken, "& .MuiOutlinedInput-notchedOutline": { borderColor: t.border } },
          },
          input: { paddingBlock: 12, height: 24, "&.Mui-disabled": { WebkitTextFillColor: t.muted }, "&::placeholder": { color: t.muted, opacity: 1 } },
          inputSizeSmall: { paddingBlock: 10 },
          multiline: { paddingBlock: 12, "& textarea": { padding: 0 } },
        },
      },
      MuiSelect: { styleOverrides: { select: { minHeight: "24px !important", lineHeight: "24px" } } },
      MuiAutocomplete: {
        styleOverrides: {
          inputRoot: { paddingBlock: "0 !important", "& .MuiAutocomplete-input": { paddingBlock: "12px !important" } },
          paper: { backgroundColor: t.overlay, border: `1px solid ${t.border}`, borderRadius: 8, boxShadow: buildShadows(mode)[1] },
          option: { minHeight: "44px !important" },
          clearIndicator: { width: 28, height: 28 },
          popupIndicator: { width: 28, height: 28 },
        },
      },
      MuiFormHelperText: { styleOverrides: { root: { marginInline: 0, marginTop: 4, fontSize: "0.875rem", lineHeight: 1.4 } } },
      MuiCheckbox: { styleOverrides: { root: { padding: 12, color: t.field } } },
      MuiSwitch: {
        styleOverrides: {
          thumb: { boxShadow: "none", border: `2px solid ${t.field}`, boxSizing: "border-box", backgroundColor: t.paper },
          track: { opacity: "1 !important", backgroundColor: t.field },
          switchBase: { "&.Mui-checked .MuiSwitch-thumb": { borderColor: t.accent } },
        },
      },
      MuiMenuItem: { styleOverrides: { root: { minHeight: 44 } } },
      MuiMenu: { styleOverrides: { paper: { borderRadius: 8, backgroundColor: t.overlay, border: `1px solid ${t.border}` } } },
      MuiChip: { styleOverrides: { root: { borderRadius: 6, fontSize: "0.875rem", height: 32, fontWeight: 400 }, outlined: { borderColor: t.borderStrong } } },
      MuiTableContainer: { styleOverrides: { root: { overflowX: "auto" } } },
      MuiTableCell: {
        styleOverrides: {
          root: { borderBottomColor: t.border, paddingBlock: 12, fontSize: "1rem", lineHeight: 1.5 },
          head: { fontSize: "0.875rem", fontWeight: 500, color: t.muted, backgroundColor: t.sunken, paddingBlock: 8, whiteSpace: "nowrap" },
        },
      },
      MuiTableRow: { styleOverrides: { root: { "tbody > &:last-of-type > td, tbody > &:last-of-type > th": { borderBottom: 0 } } } },
      MuiTableSortLabel: { styleOverrides: { root: { "&:focus-visible": focusRing } } },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 12, backgroundColor: t.overlay, border: `1px solid ${t.border}` },
          paperWidthXs: { maxWidth: 440 },
          paperWidthSm: { maxWidth: 600 },
        },
      },
      MuiDialogTitle: { styleOverrides: { root: { paddingTop: 24, paddingBottom: 8 } } },
      MuiDialogActions: { styleOverrides: { root: { padding: "8px 24px 24px" } } },
      MuiBackdrop: { styleOverrides: { root: { "&:not(.MuiBackdrop-invisible)": { backgroundColor: "rgba(10, 10, 14, 0.55)" } } } },
      MuiTooltip: {
        defaultProps: { enterDelay: 200, enterNextDelay: 100 },
        styleOverrides: { tooltip: { borderRadius: 6, padding: "6px 10px", fontSize: "0.875rem", fontWeight: 400, backgroundColor: t.ink, color: t.canvas } },
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 8, fontSize: "1rem", alignItems: "center", color: t.ink, border: `1px solid ${t.border}`, backgroundColor: t.paper },
          action: { paddingTop: 0, marginRight: 0, alignItems: "center" },
          message: { minWidth: 0 },
        },
      },
      MuiLinearProgress: { styleOverrides: { root: { borderRadius: 4, height: 6, backgroundColor: alpha(t.accent, 0.15) } } },
      MuiSkeleton: { defaultProps: { animation: "pulse" }, styleOverrides: { root: { backgroundColor: alpha(t.ink, mode === "light" ? 0.07 : 0.1), borderRadius: 8 } } },
    },
  });
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<PaletteMode>(getInitialMode);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
    document.documentElement.style.colorScheme = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tokens[mode].cover.bg);
  }, [mode]);

  const toggleMode = () => {
    setMode((prev) => {
      const next = prev === "light" ? "dark" : "light";
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const theme = useMemo(() => buildTheme(mode), [mode]);

  return (
    <ThemeModeContext.Provider value={{ mode, toggleMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

const coverTheme = buildTheme("dark", true);

/** Wrap anything that sits on the black frame, so text, fields and buttons stay readable there. */
export function OnCover({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={coverTheme}>{children}</ThemeProvider>;
}

export function useThemeMode(): ThemeModeContextValue {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) throw new Error("useThemeMode must be used within AppThemeProvider");
  return ctx;
}
