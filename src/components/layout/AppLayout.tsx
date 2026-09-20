import { useState, type ReactNode } from "react";
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Typography,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  useMediaQuery,
  useTheme,
  Tooltip,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import MenuIcon from "@mui/icons-material/Menu";
import DashboardIcon from "@mui/icons-material/DashboardOutlined";
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCartOutlined";
import HistoryIcon from "@mui/icons-material/HistoryOutlined";
import ChecklistIcon from "@mui/icons-material/ChecklistOutlined";
import Inventory2Icon from "@mui/icons-material/Inventory2Outlined";
import CategoryIcon from "@mui/icons-material/CategoryOutlined";
import BarChartIcon from "@mui/icons-material/BarChartOutlined";
import SavingsIcon from "@mui/icons-material/SavingsOutlined";
import PersonIcon from "@mui/icons-material/PersonOutline";
import LogoutIcon from "@mui/icons-material/LogoutOutlined";
import Brightness4Icon from "@mui/icons-material/Brightness4Outlined";
import Brightness7Icon from "@mui/icons-material/Brightness7Outlined";
import ShoppingBasketIcon from "@mui/icons-material/ShoppingBasket";
import { useNavigate, useLocation, Link as RouterLink } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useThemeMode } from "../../contexts/ThemeModeContext";
import GlobalSearch from "../common/GlobalSearch";

const DRAWER_WIDTH = 256;

const NAV_ITEMS = [
  { label: "Dashboard", icon: DashboardIcon, path: "/" },
  { label: "New Shopping", icon: AddShoppingCartIcon, path: "/shopping/new" },
  { label: "Shopping History", icon: HistoryIcon, path: "/history" },
  { label: "Shopping Lists", icon: ChecklistIcon, path: "/lists" },
  { label: "My Items", icon: Inventory2Icon, path: "/my-items" },
  { label: "Categories", icon: CategoryIcon, path: "/categories" },
  { label: "Reports", icon: BarChartIcon, path: "/reports" },
  { label: "Budget", icon: SavingsIcon, path: "/budget" },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const reduceMotion = useReducedMotion();

  const initials =
    ((profile?.firstName?.[0] || "") + (profile?.lastName?.[0] || "")).toUpperCase() || "U";

  const handleLogout = async () => {
    setAnchorEl(null);
    await logout();
    navigate("/login");
  };

  const drawerContent = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Toolbar sx={{ gap: 1.25, py: 2.5 }}>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: (t) => `linear-gradient(135deg, ${t.palette.primary.main}, ${t.palette.primary.dark})`,
            color: (t) => t.palette.primary.contrastText,
            boxShadow: (t) => `0 6px 16px ${alpha(t.palette.primary.main, 0.35)}`,
          }}
        >
          <ShoppingBasketIcon fontSize="small" />
        </Box>
        <Typography variant="h6" noWrap fontWeight={800} sx={{ letterSpacing: "-0.01em" }}>
          ShopTrack
        </Typography>
      </Toolbar>
      <List sx={{ px: 1.5, flexGrow: 1, position: "relative" }}>
        {NAV_ITEMS.map((item) => {
          const selected = item.path === "/" ? location.pathname === "/" : location.pathname.startsWith(item.path);
          return (
            <ListItemButton
              key={item.path}
              component={RouterLink}
              to={item.path}
              selected={selected}
              onClick={() => setMobileOpen(false)}
              sx={{
                mb: 0.5,
                position: "relative",
                overflow: "hidden",
                color: selected ? "primary.main" : "text.secondary",
                "&:hover": { backgroundColor: "transparent" },
                "&.Mui-selected": { backgroundColor: "transparent" },
                "&.Mui-selected:hover": { backgroundColor: "transparent" },
              }}
            >
              {selected && !reduceMotion && (
                <Box
                  component={motion.div}
                  layoutId="nav-active-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  sx={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: 10,
                    background: (t) =>
                      `linear-gradient(135deg, ${alpha(t.palette.primary.main, t.palette.mode === "light" ? 0.14 : 0.24)}, ${alpha(
                        t.palette.primary.main,
                        t.palette.mode === "light" ? 0.05 : 0.12
                      )})`,
                  }}
                />
              )}
              {selected && reduceMotion && (
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: 10,
                    background: (t) => alpha(t.palette.primary.main, t.palette.mode === "light" ? 0.12 : 0.22),
                  }}
                />
              )}
              <ListItemIcon sx={{ minWidth: 40, color: "inherit", position: "relative" }}>
                <item.icon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontWeight: selected ? 700 : 500, fontSize: "0.9rem" }}
                sx={{ position: "relative" }}
              />
            </ListItemButton>
          );
        })}
      </List>
      <Divider sx={{ mx: 1.5 }} />
      <List sx={{ px: 1.5, py: 1.5 }}>
        <ListItemButton component={RouterLink} to="/profile" sx={{ borderRadius: 2 }}>
          <ListItemIcon sx={{ minWidth: 40 }}>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Profile" primaryTypographyProps={{ fontWeight: 500, fontSize: "0.9rem" }} />
        </ListItemButton>
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          borderBottom: 1,
          borderColor: "divider",
          bgcolor: (t) => alpha(t.palette.background.paper, 0.85),
          backdropFilter: "blur(10px)",
        }}
      >
        <Toolbar sx={{ gap: 1.5 }}>
          {!isDesktop && (
            <IconButton edge="start" onClick={() => setMobileOpen(true)}>
              <MenuIcon />
            </IconButton>
          )}
          <Box sx={{ flexGrow: 1, maxWidth: 480 }}>
            <GlobalSearch />
          </Box>
          <Box sx={{ flexGrow: 1 }} />
          <Tooltip title={mode === "light" ? "Switch to dark mode" : "Switch to light mode"}>
            <IconButton onClick={toggleMode} sx={{ overflow: "hidden" }}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={mode}
                  initial={reduceMotion ? undefined : { rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={reduceMotion ? undefined : { rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  style={{ display: "flex" }}
                >
                  {mode === "light" ? <Brightness4Icon fontSize="small" /> : <Brightness7Icon fontSize="small" />}
                </motion.span>
              </AnimatePresence>
            </IconButton>
          </Tooltip>
          <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ p: 0.5 }}>
            <Avatar
              sx={{
                width: 36,
                height: 36,
                fontSize: 14,
                fontWeight: 700,
                background: (t) => `linear-gradient(135deg, ${t.palette.primary.main}, ${t.palette.primary.dark})`,
              }}
            >
              {initials}
            </Avatar>
          </IconButton>
          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
            <Box sx={{ px: 2, py: 1 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                {profile?.firstName} {profile?.lastName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {profile?.email}
              </Typography>
            </Box>
            <Divider />
            <MenuItem
              onClick={() => {
                setAnchorEl(null);
                navigate("/profile");
              }}
            >
              <ListItemIcon>
                <PersonIcon fontSize="small" />
              </ListItemIcon>
              Profile & Settings
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <ListItemIcon>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant={isDesktop ? "permanent" : "temporary"}
          open={isDesktop ? true : mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              boxSizing: "border-box",
              borderRight: 1,
              borderColor: "divider",
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          // `pt` must repeat its clearance at every breakpoint the `p`
          // shorthand below also sets — otherwise, at a breakpoint where
          // only `p` has an entry (e.g. lg), that shorthand's implied
          // padding-top silently overrides the header-clearance value from
          // a smaller breakpoint, and page content slides under the fixed
          // AppBar. Keeping both in lockstep is what avoids that.
          p: { xs: 2, sm: 3, lg: 4 },
          pt: { xs: 9, sm: 10, lg: 10 },
        }}
      >
        <Box sx={{ maxWidth: 1240, mx: "auto" }}>{children}</Box>
      </Box>
    </Box>
  );
}
