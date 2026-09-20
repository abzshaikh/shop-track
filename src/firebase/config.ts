import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, getFirestore } from "firebase/firestore";

// Firebase configuration for the "Shopping Management" project.
// Values are safe to expose client-side; access is controlled by
// Firestore security rules (see firestore.rules) and Firebase Auth.
const firebaseConfig = {
  apiKey: "AIzaSyBqHIFfw1WGBE6_9O3loZ30JM-diM2RGx8",
  authDomain: "shopping-management-6a314.firebaseapp.com",
  projectId: "shopping-management-6a314",
  storageBucket: "shopping-management-6a314.firebasestorage.app",
  messagingSenderId: "412456887509",
  appId: "1:412456887509:web:9aced466e9aa5ff30fae5c",
  measurementId: "G-LJRZ7HB7HF",
};

export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Optional fields throughout the app (item notes, trip notes, etc.) are
// modeled as `field?: string` and left as `undefined` in memory when empty —
// Firestore normally rejects `undefined` values outright. Rather than having
// every call site remember to strip empty optional fields before writing,
// tell the SDK to just omit them (equivalent to never having set the key).
let firestoreDb;
try {
  firestoreDb = initializeFirestore(app, { ignoreUndefinedProperties: true });
} catch {
  // initializeFirestore throws if it's already been initialized (e.g. React
  // StrictMode double-invoke in dev, or hot reload) — fall back to the
  // existing instance rather than crashing.
  firestoreDb = getFirestore(app);
}
export const db = firestoreDb;
