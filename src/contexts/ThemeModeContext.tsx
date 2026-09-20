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
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// ---------------------------------------------------------------------------
// Design tokens. This is the single source of truth for color across the
// app — every screen reads from these via the MUI theme rather than
// hardcoding hex values, so light/dark stay perfectly in sync everywhere.
// ---------------------------------------------------------------------------
// "Violet Slate" — tech-forward and a little premium: a cool violet primary
// against a slate-ink neutral, with a warm gold secondary for contrast.
const tokens = {
  light: {
    primary: "#5B4B9E",
    primaryDark: "#4B3D86",
    secondary: "#D9A23B",
    background: "#F5F4F9",
    surface: "#FFFFFF",
    surfaceElevated: "#FFFFFF",
    border: "rgba(29, 27, 46, 0.09)",
    borderStrong: "rgba(29, 27, 46, 0.16)",
    textPrimary: "#1D1B2E",
    textSecondary: "#5B5770",
    textMuted: "#8A85A0",
    success: "#2E9E6B",
    warning: "#B8862E",
    error: "#D8434B",
    info: "#5470C4",
  },
  dark: {
    primary: "#8D7FD1",
    primaryDark: "#6C5AB0",
    secondary: "#E8B563",
    background: "#121022",
    surface: "#1B1830",
    surfaceElevated: "#211D3A",
    border: "rgba(255, 255, 255, 0.08)",
    borderStrong: "rgba(255, 255, 255, 0.14)",
    textPrimary: "#EDEBF5",
    textSecondary: "#B3AEC7",
    textMuted: "#7A7591",
    success: "#4FCB93",
    warning: "#E8B563",
    error: "#F0707A",
    info: "#8FA8E8",
  },
};

const FONT_STACK = [
  '"Plus Jakarta Sans"',
  "Inter",
  "-apple-system",
  "BlinkMacSystemFont",
  "Segoe UI",
  "Roboto",
  "Helvetica Neue",
  "Arial",
  "sans-serif",
].join(",");

// A restrained, layered shadow scale (soft + directional) instead of MUI's
// default heavy elevation shadows — this is most of what makes surfaces feel
// "premium" rather than "Material Design default".
function buildShadows(mode: PaletteMode): Theme["shadows"] {
  const tint = mode === "light" ? "15, 30, 24" : "0, 0, 0";
  const a = (v: number) => `rgba(${tint}, ${v})`;
  const soft = `0 1px 2px ${a(0.04)}, 0 1px 1px ${a(0.03)}`;
  const sm = `0 2px 6px ${a(0.06)}, 0 1px 2px ${a(0.04)}`;
  const md = `0 8px 24px ${a(0.08)}, 0 2px 6px ${a(0.05)}`;
  const lg = `0 16px 40px ${a(0.12)}, 0 4px 12px ${a(0.06)}`;
  const xl = `0 24px 64px ${a(0.16)}, 0 8px 20px ${a(0.08)}`;
  const scale = [soft, sm, sm, md, md, md, lg, lg, lg, lg, lg, lg, xl, xl, xl, xl, xl, xl, xl, xl, xl, xl, xl, xl, xl];
  return ["none", ...scale] as unknown as Theme["shadows"];
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<PaletteMode>(getInitialMode);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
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

  const theme = useMemo(() => {
    const t = tokens[mode];
    const shadows = buildShadows(mode);

    return createTheme({
      palette: {
        mode,
        primary: { main: t.primary, dark: t.primaryDark, contrastText: mode === "light" ? "#FFFFFF" : "#06120C" },
        secondary: { main: t.secondary, contrastText: "#1A1206" },
        success: { main: t.success },
        warning: { main: t.warning },
        error: { main: t.error },
        info: { main: t.info },
        background: { default: t.background, paper: t.surface },
        divider: t.border,
        text: { primary: t.textPrimary, secondary: t.textSecondary, disabled: t.textMuted },
      },
      shape: { borderRadius: 14 },
      shadows,
      typography: {
        fontFamily: FONT_STACK,
        h1: { fontWeight: 800, letterSpacing: "-0.02em" },
        h2: { fontWeight: 800, letterSpacing: "-0.02em" },
        h3: { fontWeight: 800, letterSpacing: "-0.015em" },
        h4: { fontWeight: 800, letterSpacing: "-0.015em" },
        h5: { fontWeight: 700, letterSpacing: "-0.01em" },
        h6: { fontWeight: 700, letterSpacing: "-0.005em" },
        subtitle1: { fontWeight: 600 },
        subtitle2: { fontWeight: 600 },
        button: { fontWeight: 600 },
        body2: { lineHeight: 1.55 },
      },
      transitions: {
        easing: {
          easeInOut: "cubic-bezier(0.4, 0, 0.2, 1)",
          easeOut: "cubic-bezier(0.16, 1, 0.3, 1)",
        },
      },
      components: {
        MuiCssBaseline: {
          styleOverrides: {
            body: {
              backgroundColor: t.background,
              transition: "background-color 200ms ease",
            },
          },
        },
        MuiPaper: {
          styleOverrides: {
            root: { backgroundImage: "none" },
          },
        },
        MuiCard: {
          defaultProps: { elevation: 0 },
          styleOverrides: {
            root: {
              borderRadius: 16,
              backgroundColor: t.surface,
              transition: "border-color 200ms ease, box-shadow 200ms ease, transform 200ms ease",
              "&.MuiCard-outlined": {
                borderColor: t.border,
              },
            },
          },
        },
        MuiButton: {
          defaultProps: { disableElevation: true },
          styleOverrides: {
            root: {
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 10,
              paddingInline: 18,
              transition: "transform 150ms ease, box-shadow 150ms ease, background-color 150ms ease, border-color 150ms ease",
              "&:active": { transform: "scale(0.97)" },
            },
            containedPrimary: {
              boxShadow: `0 1px 2px ${alpha(t.primary, 0.25)}`,
              "&:hover": {
                transform: "translateY(-1px)",
                boxShadow: `0 8px 20px ${alpha(t.primary, 0.28)}`,
              },
            },
            outlined: {
              borderColor: t.border,
              "&:hover": { borderColor: t.primary, backgroundColor: alpha(t.primary, mode === "light" ? 0.06 : 0.12) },
            },
            sizeLarge: { paddingBlock: 12, fontSize: "0.95rem" },
          },
        },
        MuiIconButton: {
          styleOverrides: {
            root: {
              transition: "transform 150ms ease, background-color 150ms ease",
              "&:hover": { transform: "translateY(-1px)" },
              "&:active": { transform: "scale(0.94)" },
            },
          },
        },
        MuiTextField: {
          defaultProps: { size: "medium" },
        },
        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              borderRadius: 10,
              transition: "box-shadow 150ms ease, border-color 150ms ease",
              "& .MuiOutlinedInput-notchedOutline": { borderColor: t.border },
              "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: t.borderStrong },
              "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                borderColor: t.primary,
                borderWidth: 1.5,
              },
              "&.Mui-focused": {
                boxShadow: `0 0 0 4px ${alpha(t.primary, mode === "light" ? 0.12 : 0.2)}`,
              },
            },
          },
        },
        MuiChip: {
          styleOverrides: {
            root: { borderRadius: 8, fontWeight: 600 },
          },
        },
        MuiTableRow: {
          styleOverrides: {
            root: {
              "&.MuiTableRow-hover:hover": {
                backgroundColor: alpha(t.primary, mode === "light" ? 0.05 : 0.09),
              },
            },
          },
        },
        MuiTableCell: {
          styleOverrides: {
            head: { fontWeight: 700, color: t.textSecondary, borderBottomColor: t.border },
            root: { borderBottomColor: t.border },
          },
        },
        MuiDialog: {
          styleOverrides: {
            paper: { borderRadius: 20 },
          },
        },
        MuiBackdrop: {
          styleOverrides: {
            root: { backdropFilter: "blur(3px)", backgroundColor: alpha(t.textPrimary, mode === "light" ? 0.32 : 0.6) },
          },
        },
        MuiMenu: {
          styleOverrides: {
            paper: {
              borderRadius: 12,
              border: `1px solid ${t.border}`,
              boxShadow: shadows[6],
            },
          },
        },
        MuiTooltip: {
          styleOverrides: {
            tooltip: {
              borderRadius: 8,
              fontSize: "0.72rem",
              fontWeight: 600,
              backgroundColor: t.textPrimary,
              color: t.background,
            },
          },
        },
        MuiAlert: {
          styleOverrides: {
            root: { borderRadius: 12 },
          },
        },
        MuiLinearProgress: {
          styleOverrides: {
            root: { borderRadius: 99, overflow: "hidden" },
          },
        },
        MuiListItemButton: {
          styleOverrides: {
            root: {
              borderRadius: 10,
              transition: "background-color 150ms ease, color 150ms ease, transform 150ms ease",
            },
          },
        },
        MuiDrawer: {
          styleOverrides: {
            paper: { backgroundColor: t.surface },
          },
        },
        MuiAppBar: {
          defaultProps: { elevation: 0 },
        },
        MuiSkeleton: {
          styleOverrides: {
            root: { backgroundColor: alpha(t.textMuted, mode === "light" ? 0.14 : 0.16) },
          },
        },
      },
    });
  }, [mode]);

  return (
    <ThemeModeContext.Provider value={{ mode, toggleMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode(): ThemeModeContextValue {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) throw new Error("useThemeMode must be used within AppThemeProvider");
  return ctx;
}
