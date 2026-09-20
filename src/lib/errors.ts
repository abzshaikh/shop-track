// Maps raw Firebase/JS errors to user-friendly messages. Never show raw
// technical error strings (e.g. "FirebaseError: Firestore/permission-denied")
// directly to end users.

const AUTH_MESSAGES: Record<string, string> = {
  "auth/invalid-email": "That email address doesn't look right.",
  "auth/user-disabled": "This account has been disabled. Contact support for help.",
  "auth/user-not-found": "No account found with that email address.",
  "auth/wrong-password": "Incorrect email or password.",
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/email-already-in-use": "An account with this email already exists. Try logging in instead.",
  "auth/weak-password": "Please choose a stronger password (at least 6 characters).",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed": "Network error. Please check your connection and try again.",
  "auth/popup-closed-by-user": "The sign-in window was closed before completing.",
  "auth/requires-recent-login": "Please log in again to complete this action.",
};

export function getFriendlyErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (!error) return fallback;
  const code = (error as { code?: string })?.code;
  if (code && AUTH_MESSAGES[code]) return AUTH_MESSAGES[code];
  if (code === "permission-denied" || code === "firestore/permission-denied") {
    return "You don't have permission to do that.";
  }
  if (code === "unavailable") {
    return "Unable to reach the server right now. Please check your connection.";
  }
  if (error instanceof Error && error.message && !error.message.startsWith("Firebase")) {
    return error.message;
  }
  return fallback;
}
