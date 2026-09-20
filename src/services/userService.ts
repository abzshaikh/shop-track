import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import type { UserProfile } from "../types";

const userDoc = (uid: string) => doc(db, "users", uid);

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(userDoc(uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function createUserProfile(
  uid: string,
  input: { firstName: string; lastName: string; email: string }
): Promise<UserProfile> {
  const profile: UserProfile = {
    uid,
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    currency: "INR",
    defaultTaxPercentage: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await setDoc(userDoc(uid), { ...profile, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return profile;
}

export async function updateUserProfile(uid: string, input: Partial<UserProfile>): Promise<void> {
  await setDoc(userDoc(uid), { ...input, updatedAt: serverTimestamp() }, { merge: true });
}
