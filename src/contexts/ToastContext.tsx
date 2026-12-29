import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Alert, Button, Snackbar, type AlertColor } from "@mui/material";
import { getErrorDetails, getFriendlyErrorMessage, isKnownError } from "../lib/errors";

interface ToastState {
  open: boolean;
  message: string;
  severity: AlertColor;
  details?: string;
}

interface ToastContextValue {
  showToast: (message: string, severity?: AlertColor) => void;
  /** Friendly message for a failed action. Unexpected errors also offer "Copy error details". */
  showError: (error: unknown, fallback: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState>({ open: false, message: "", severity: "success" });

  const showToast = useCallback((message: string, severity: AlertColor = "success") => {
    setToast({ open: true, message, severity });
  }, []);

  const showError = useCallback((error: unknown, fallback: string) => {
    setToast({ open: true, severity: "error", message: getFriendlyErrorMessage(error, fallback), details: isKnownError(error) ? undefined : getErrorDetails(error) });
  }, []);

  const handleClose = () => setToast((t) => ({ ...t, open: false }));
  const value = useMemo(() => ({ showToast, showError }), [showToast, showError]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Snackbar
        open={toast.open}
        autoHideDuration={toast.severity === "error" ? 10000 : 4000}
        onClose={(_, reason) => reason !== "clickaway" && handleClose()}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: 88, sm: 24 } }}
      >
        <Alert
          severity={toast.severity}
          onClose={toast.details ? undefined : handleClose}
          sx={{ width: "100%", maxWidth: 560, bgcolor: (t) => t.palette.overlay, boxShadow: 6 }}
          action={
            toast.details ? (
              <Button size="small" onClick={() => { void navigator.clipboard?.writeText(toast.details!); handleClose(); }}>
                Copy error details
              </Button>
            ) : undefined
          }
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
