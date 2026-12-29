import type { ComponentType, MouseEvent } from "react";
import { Box, IconButton, Tooltip, type SvgIconProps, type SxProps, type Theme } from "@mui/material";

export function Kbd({ children }: { children: string }) {
  return (
    <Box component="kbd" sx={{ ml: 1, px: 0.75, py: 0.25, border: "1px solid", borderColor: "currentColor", borderRadius: "4px", fontFamily: "inherit", fontSize: "0.75rem", opacity: 0.8 }}>
      {children}
    </Box>
  );
}

/** Square icon button that always has a tooltip (hover and focus) and a matching accessible name. */
export default function IconAction({
  label,
  tooltip,
  icon: Icon,
  onClick,
  danger = false,
  shortcut,
  expanded,
  sx,
}: {
  label: string;
  tooltip?: string;
  icon: ComponentType<SvgIconProps>;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  danger?: boolean;
  shortcut?: string;
  expanded?: boolean;
  sx?: SxProps<Theme>;
}) {
  return (
    <Tooltip describeChild title={<>{tooltip ?? label}{shortcut && <Kbd>{shortcut}</Kbd>}</>}>
      <IconButton
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        onClick={onClick}
        sx={[danger ? { "&:hover": { color: "error.main" } } : {}, ...(Array.isArray(sx) ? sx : [sx])]}
      >
        <Icon sx={{ fontSize: 20 }} />
      </IconButton>
    </Tooltip>
  );
}
