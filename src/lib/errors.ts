// Turns raw Firebase/JS errors into copy that says what happened and what to
// do next. Codes and stack traces never reach the screen; they are available
// through "Copy error details" instead (see ToastContext).

const MESSAGES: Record<string, string> = {
  "auth/invalid-email": "Enter an email address like name@example.com.",
  "auth/user-disabled": "This account is switched off. Contact support to turn it back on.",
  "auth/user-not-found": "That email and password don't match an account. Check both and try again.",
  "auth/wrong-password": "That email and password don't match an account. Check both and try again.",
  "auth/invalid-credential": "That email and password don't match an account. Check both and try again.",
  "auth/email-already-in-use": "This email already has an account. Log in instead, or use another email.",
  "auth/weak-password": "Choose a password with at least 6 characters.",
  "auth/too-many-requests": "Too many tries in a row. Wait a minute, then try again.",
  "auth/network-request-failed": "We couldn't reach the server. Check your connection and try again.",
  "auth/popup-closed-by-user": "The sign-in window closed early. Open it again to finish.",
  "auth/requires-recent-login": "Log out and back in, then try this again.",
  "permission-denied": "This account can't make that change. Log out and back in, then try again.",
  unavailable: "We couldn't reach the server. Check your connection and try again.",
};

function errorCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code.replace(/^firestore\//, "") : undefined;
}

export function isKnownError(error: unknown): boolean {
  const code = errorCode(error);
  return !!code && code in MESSAGES;
}

export function getFriendlyErrorMessage(error: unknown, fallback = "Something went wrong. Try again in a moment."): string {
  const code = errorCode(error);
  return (code && MESSAGES[code]) || fallback;
}

/** A short, support-friendly description to copy. No stack trace, no user data. */
export function getErrorDetails(error: unknown): string {
  return JSON.stringify({
    code: errorCode(error) ?? (error instanceof Error ? error.name : "unknown"),
    message: error instanceof Error ? error.message : String(error),
    route: window.location.pathname,
    time: new Date().toISOString(),
  });
}
