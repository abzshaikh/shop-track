import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import type { Budget } from "../types";

const budgetId = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`;
const budgetDoc = (uid: string, year: number, month: number) =>
  doc(db, "users", uid, "budgets", budgetId(year, month));

export async function getBudget(uid: string, year: number, month: number): Promise<Budget | null> {
  const snap = await getDoc(budgetDoc(uid, year, month));
  if (!snap.exists()) return null;
  const data = snap.data();
  return { id: snap.id, userId: uid, ...data } as Budget;
}

export async function setBudget(uid: string, year: number, month: number, amount: number): Promise<void> {
  await setDoc(
    budgetDoc(uid, year, month),
    {
      month,
      year,
      amount,
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}
