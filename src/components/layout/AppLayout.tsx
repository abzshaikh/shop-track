import { useState, type ComponentType, type ReactNode } from "react";
import { Avatar, Box, Button, ButtonBase, Divider, Drawer, ListItemIcon, Menu, MenuItem, Tooltip, Typography, type SvgIconProps } from "@mui/material";
import SpaceDashboardIcon from "@mui/icons-material/SpaceDashboardOutlined";
import AddIcon from "@mui/icons-material/Add";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLongOutlined";
import ChecklistIcon from "@mui/icons-material/ChecklistOutlined";
import Inventory2Icon from "@mui/icons-material/Inventory2Outlined";
import CategoryIcon from "@mui/icons-material/CategoryOutlined";
import BarChartIcon from "@mui/icons-material/BarChartOutlined";
import SavingsIcon from "@mui/icons-material/SavingsOutlined";
import PersonIcon from "@mui/icons-material/PersonOutline";
import LogoutIcon from "@mui/icons-material/LogoutOutlined";
import DarkModeIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeIcon from "@mui/icons-material/LightModeOutlined";
import MenuIcon from "@mui/icons-material/Menu";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { OnCover, useThemeMode } from "../../contexts/ThemeModeContext";
import { Brand, BrandMark } from "../common/Brand";
import GlobalSearch from "../common/GlobalSearch";
import IconAction from "../common/IconAction";

interface NavItem {
  label: string;
  icon: ComponentType<SvgIconProps>;
  path: string;
}

const ADD_TRIP = "/shopping/new";
const DASHBOARD: NavItem = { label: "Dashboard", icon: SpaceDashboardIcon, path: "/" };
const HISTORY: NavItem = { label: "Shopping history", icon: ReceiptLongIcon, path: "/history" };
const LISTS: NavItem = { label: "Shopping lists", icon: ChecklistIcon, path: "/lists" };
const NAV: NavItem[] = [
  DASHBOARD,
  HISTORY,
  LISTS,
  { label: "My items", icon: Inventory2Icon, path: "/my-items" },
  { label: "Categories", icon: CategoryIcon, path: "/categories" },
  { label: "Reports", icon: BarChartIcon, path: "/reports" },
  { label: "Budget", icon: SavingsIcon, path: "/budget" },
];

const RAIL = 72;
const SIDEBAR = 248;
const railOnly = { display: { xs: "none", sm: "flex", lg: "none" } };
const fullOnly = { display: { xs: "none", lg: "flex" } };

function useIsActive() {
  const { pathname } = useLocation();
  return (path: string) => (path === "/" ? pathname === "/" : pathname.startsWith(path));
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Tooltip title={item.label} placement="right" slotProps={{ popper: { sx: { display: { lg: "none" } } } }}>
      <ButtonBase
        component={RouterLink}
        to={item.path}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        sx={(t) => ({
          width: "100%",
          minHeight: 44,
          borderRadius: "8px",
          justifyContent: { xs: "center", lg: "flex-start" },
          gap: 1.5,
          px: { xs: 0, lg: 1.5 },
          color: active ? t.palette.cover.textStrong : t.palette.cover.text,
          bgcolor: active ? t.palette.cover.active : "transparent",
          "&:hover": { bgcolor: active ? t.palette.cover.active : t.palette.cover.hover, color: t.palette.cover.textStrong },
          "&:focus-visible": { outline: "2px solid #fff", outlineOffset: -2 },
        })}
      >
        <item.icon sx={{ fontSize: 20 }} />
        <Typography component="span" sx={{ display: { xs: "none", lg: "inline" }, fontWeight: active ? 500 : 400 }}>
          {item.label}
        </Typography>
      </ButtonBase>
    </Tooltip>
  );
}

function Sidebar() {
  const isActive = useIsActive();
  return (
    <Box
      component="nav"
      aria-label="Main menu"
      className="no-print"
      sx={{
        display: { xs: "none", sm: "flex" },
        flexDirection: "column",
        position: "sticky",
        top: 0,
        zIndex: 2,
        height: "100vh",
        width: { sm: RAIL, lg: SIDEBAR },
        flexShrink: 0,
        boxSizing: "border-box",
        px: { sm: 1.5, lg: 2 },
        py: 2,
        overflowY: "auto",
        bgcolor: (t) => t.palette.cover.bg,
      }}
    >
      <Box sx={{ ...fullOnly, px: 1, py: 0.75, mb: 3 }}>
        <Brand color="#fff" />
      </Box>
      <Box sx={{ ...railOnly, justifyContent: "center", py: 0.75, mb: 3 }}>
        <BrandMark />
      </Box>
      <Button component={RouterLink} to={ADD_TRIP} variant="contained" startIcon={<AddIcon />} sx={{ ...fullOnly, mb: 2 }}>
        Add trip
      </Button>
      <Tooltip title="Add trip" placement="right">
        <ButtonBase component={RouterLink} to={ADD_TRIP} aria-label="Add trip" sx={{ ...railOnly, bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" }, height: 44, borderRadius: "8px", mb: 2, flexShrink: 0 }}>
          <AddIcon sx={{ fontSize: 20 }} />
        </ButtonBase>
      </Tooltip>
      <Box sx={{ display: "grid", gap: 0.5 }}>
        {NAV.map((item) => (
          <SideLink key={item.path} item={item} active={isActive(item.path)} />
        ))}
      </Box>
    </Box>
  );
}

function BottomBar({ onMenu, menuOpen }: { onMenu: () => void; menuOpen: boolean }) {
  const isActive = useIsActive();
  const tab = (active: boolean) => ({
    flex: 1,
    minWidth: 0,
    minHeight: 60,
    flexDirection: "column",
    gap: 0.25,
    fontFamily: "inherit",
    color: active ? "primary.main" : "text.secondary",
    fontWeight: active ? 500 : 400,
    "&:focus-visible": { outlineOffset: -2 },
  });
  const text = (label: string) => (
    <Box component="span" sx={{ fontSize: "0.75rem", lineHeight: 1.3 }}>
      {label}
    </Box>
  );
  return (
    <Box
      component="nav"
      aria-label="Main menu"
      className="no-print"
      sx={{ display: { xs: "flex", sm: "none" }, position: "fixed", insetInline: 0, bottom: 0, zIndex: "appBar", bgcolor: "background.paper", borderTop: 1, borderColor: "divider", pb: "env(safe-area-inset-bottom)" }}
    >
      {[{ ...DASHBOARD, label: "Home" }, { ...HISTORY, label: "History" }].map((i) => (
        <ButtonBase key={i.path} component={RouterLink} to={i.path} aria-current={isActive(i.path) ? "page" : undefined} sx={tab(isActive(i.path))}>
          <i.icon sx={{ fontSize: 22 }} />
          {text(i.label)}
        </ButtonBase>
      ))}
      <ButtonBase component={RouterLink} to={ADD_TRIP} aria-current={isActive(ADD_TRIP) ? "page" : undefined} sx={{ ...tab(true), color: "text.primary" }}>
        <Box component="span" sx={{ display: "grid", placeItems: "center", width: 44, height: 28, borderRadius: "8px", bgcolor: "primary.main", color: "primary.contrastText" }}>
          <AddIcon sx={{ fontSize: 22 }} />
        </Box>
        {text("Add trip")}
      </ButtonBase>
      <ButtonBase component={RouterLink} to={LISTS.path} aria-current={isActive(LISTS.path) ? "page" : undefined} sx={tab(isActive(LISTS.path))}>
        <LISTS.icon sx={{ fontSize: 22 }} />
        {text("Lists")}
      </ButtonBase>
      <ButtonBase onClick={onMenu} aria-haspopup="dialog" aria-expanded={menuOpen} sx={tab(false)}>
        <MenuIcon sx={{ fontSize: 22 }} />
        {text("Menu")}
      </ButtonBase>
    </Box>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const navigate = useNavigate();
  const isActive = useIsActive();
  const { profile, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();

  const fullName = `${profile?.firstName ?? ""} ${profile?.lastName ?? ""}`.trim();
  const initials = ((profile?.firstName?.[0] || "") + (profile?.lastName?.[0] || "")).toUpperCase() || "U";

  const handleLogout = async () => {
    setAnchorEl(null);
    await logout();
    navigate("/login");
  };

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <OnCover>
        <Button
          className="no-print"
          href="#main"
          variant="contained"
          onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}
          sx={{ position: "fixed", top: 8, left: 8, zIndex: "tooltip", transform: "translateY(-200%)", "&:focus-visible": { transform: "none" } }}
        >
          Skip to main content
        </Button>
        <Sidebar />
      </OnCover>

      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <OnCover>
          <Box
            component="header"
            className="no-print"
            sx={{ position: "sticky", top: 0, zIndex: "appBar", bgcolor: "background.default", color: "text.primary" }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, maxWidth: 1280, mx: "auto", boxSizing: "border-box", px: { xs: 2, sm: 3, lg: 5 }, py: 1 }}>
              <Box sx={{ display: { xs: "block", sm: "none" }, mr: 0.5 }}>
                <BrandMark />
              </Box>
              <Box sx={{ flex: 1, maxWidth: 520, minWidth: 0 }}>
                <GlobalSearch />
              </Box>
              <Box sx={{ flex: { xs: 0, sm: 1 } }} />
              <IconAction label={mode === "light" ? "Use dark theme" : "Use light theme"} icon={mode === "light" ? DarkModeIcon : LightModeIcon} onClick={toggleMode} />
              <Tooltip title="Open account menu">
                <ButtonBase
                  aria-label={`Open account menu for ${fullName || "your account"}`}
                  aria-haspopup="menu"
                  aria-expanded={Boolean(anchorEl)}
                  onClick={(e) => setAnchorEl(e.currentTarget)}
                  sx={{ width: 44, height: 44, borderRadius: "8px" }}
                >
                  <Avatar src={profile?.avatarUrl || undefined} sx={{ width: 36, height: 36, fontSize: "0.875rem", fontWeight: 500, bgcolor: "primary.main", color: "primary.contrastText" }}>
                    {initials}
                  </Avatar>
                </ButtonBase>
              </Tooltip>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
              >
                <Box component="li" role="presentation" sx={{ px: 2, pt: 1, pb: 1.5 }}>
                  <Typography sx={{ fontWeight: 500 }}>{fullName}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {profile?.email}
                  </Typography>
                </Box>
                <Divider component="li" sx={{ mb: 1 }} />
                <MenuItem onClick={() => { setAnchorEl(null); navigate("/profile"); }}>
                  <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>
                  Edit profile
                </MenuItem>
                <MenuItem onClick={handleLogout}>
                  <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                  Log out
                </MenuItem>
              </Menu>
            </Box>
          </Box>
        </OnCover>

        <Box
          component="main"
          id="main"
          tabIndex={-1}
          sx={{ position: "relative", zIndex: 0, flex: 1, width: "100%", maxWidth: 1280, mx: "auto", boxSizing: "border-box", px: { xs: 2, sm: 3, lg: 5 }, pb: { xs: 14, sm: 8 }, outline: "none !important", "@media print": { p: 0 } }}
        >
          {children}
        </Box>
      </Box>

      <BottomBar onMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
      <Drawer
        anchor="bottom"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        sx={{ display: { sm: "none" } }}
        slotProps={{ paper: { role: "dialog", "aria-modal": true, "aria-label": "Main menu", sx: { borderRadius: "12px 12px 0 0", bgcolor: (t) => t.palette.overlay, p: 2, pb: 3 } } }}
      >
        <Box component="nav" aria-label="All pages" sx={{ display: "grid", gap: 0.5 }}>
          {[...NAV, { label: "Profile", icon: PersonIcon, path: "/profile" }].map((item) => {
            const active = isActive(item.path);
            return (
              <ButtonBase
                key={item.path}
                component={RouterLink}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                sx={{ minHeight: 48, px: 2, gap: 2, justifyContent: "flex-start", borderRadius: "8px", bgcolor: active ? "action.selected" : "transparent", color: active ? "primary.main" : "text.primary" }}
              >
                <item.icon sx={{ fontSize: 22 }} />
                <Typography component="span" sx={{ fontWeight: active ? 500 : 400 }}>
                  {item.label}
                </Typography>
              </ButtonBase>
            );
          })}
        </Box>
      </Drawer>
    </Box>
  );
}
