import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  type User,
} from "firebase/auth";
import { auth } from "../firebase/config";
import { createUserProfile, getUserProfile, updateUserProfile } from "../services/userService";
import { ensureDefaultCategories } from "../services/categoriesService";
import type { UserProfile } from "../types";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  register: (firstName: string, lastName: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveProfile: (input: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        let p = await getUserProfile(u.uid);
        if (!p) {
          const [firstName, ...rest] = (u.displayName || "").split(" ");
          p = await createUserProfile(u.uid, {
            firstName: firstName || "User",
            lastName: rest.join(" ") || "",
            email: u.email || "",
          });
        }
        setProfile(p);
        // Fire and forget: make sure the user has a starting category set.
        ensureDefaultCategories(u.uid).catch(() => void 0);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const register = async (firstName: string, lastName: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: `${firstName} ${lastName}`.trim() });
    const p = await createUserProfile(cred.user.uid, { firstName, lastName, email });
    setProfile(p);
    await ensureDefaultCategories(cred.user.uid);
  };

  const login = async (email: string, password: string, remember = true) => {
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
    await signInWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const refreshProfile = async () => {
    if (!user) return;
    const p = await getUserProfile(user.uid);
    setProfile(p);
  };

  const saveProfile = async (input: Partial<UserProfile>) => {
    if (!user) return;
    await updateUserProfile(user.uid, input);
    setProfile((prev) => (prev ? { ...prev, ...input, updatedAt: Date.now() } : prev));
  };

  const value = useMemo(
    () => ({ user, profile, loading, register, login, logout, resetPassword, refreshProfile, saveProfile }),
    [user, profile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
