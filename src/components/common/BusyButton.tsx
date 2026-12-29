import { Button, CircularProgress, type ButtonProps } from "@mui/material";

/** A button that shows its own progress. It is only ever inert while its action is running. */
export default function BusyButton({ busy = false, busyLabel, children, startIcon, onClick, ...rest }: ButtonProps & { busy?: boolean; busyLabel: string }) {
  return (
    <Button
      variant="contained"
      {...rest}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      startIcon={busy ? <CircularProgress className="loader-delay" color="inherit" size={18} thickness={5} /> : startIcon}
      onClick={(e) => {
        if (busy) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
    >
      {busy ? busyLabel : children}
    </Button>
  );
}
