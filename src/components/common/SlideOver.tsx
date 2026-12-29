import { useId, type FormEventHandler, type ReactNode } from "react";
import { Box, Drawer, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import IconAction from "./IconAction";

/** Right-hand panel for short tasks that keep the page in view. Full height and full width on phones. */
export default function SlideOver({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  width = 480,
  onSubmit,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
  onSubmit?: FormEventHandler;
}) {
  const titleId = useId();
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{ paper: { role: "dialog", "aria-modal": true, "aria-labelledby": titleId, sx: { width: `min(${width}px, 100vw)`, bgcolor: (t) => t.palette.overlay } } }}
    >
      <Box component={onSubmit ? "form" : "div"} noValidate={onSubmit ? true : undefined} onSubmit={onSubmit} sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2, px: 3, pt: 2, pb: 2, borderBottom: 1, borderColor: "divider" }}>
          <Box sx={{ flex: 1, minWidth: 0, pt: 1 }}>
            <Typography id={titleId} variant="h2" sx={{ overflowWrap: "anywhere" }}>
              {title}
            </Typography>
            {description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {description}
              </Typography>
            )}
          </Box>
          <IconAction label="Close panel" icon={CloseIcon} onClick={onClose} shortcut="Esc" />
        </Box>
        <Box sx={{ flex: 1, overflowY: "auto", px: 3, py: 3 }}>{children}</Box>
        {footer && <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 1, px: 3, py: 2, borderTop: 1, borderColor: "divider" }}>{footer}</Box>}
      </Box>
    </Drawer>
  );
}
