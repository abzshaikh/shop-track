import { useId } from "react";
import { Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Button } from "@mui/material";
import BusyButton from "./BusyButton";

interface ConfirmDialogProps {
  open: boolean;
  /** Names the thing: Delete "Weekly groceries"? */
  title: string;
  message: string;
  confirmLabel: string;
  busyLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ open, title, message, confirmLabel, busyLabel = "Deleting…", loading = false, onConfirm, onCancel }: ConfirmDialogProps) {
  const id = useId();
  return (
    <Dialog open={open} onClose={loading ? undefined : onCancel} maxWidth="xs" fullWidth aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`} role="alertdialog">
      <DialogTitle id={`${id}-t`} sx={{ overflowWrap: "anywhere" }}>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText id={`${id}-d`}>{message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} autoFocus>
          Cancel
        </Button>
        <BusyButton color="error" busy={loading} busyLabel={busyLabel} onClick={onConfirm}>
          {confirmLabel}
        </BusyButton>
      </DialogActions>
    </Dialog>
  );
}
