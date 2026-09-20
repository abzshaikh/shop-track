import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
  arrayUnion,
} from "firebase/firestore";
import { db } from "../firebase/config";
import type { SavedItem, Unit } from "../types";

const itemsCol = (uid: string) => collection(db, "users", uid, "savedItems");
const itemDoc = (uid: string, id: string) => doc(db, "users", uid, "savedItems", id);

function serialize(id: string, uid: string, data: Record<string, unknown>): SavedItem {
  const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : (data.createdAt as number) || Date.now();
  const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : (data.updatedAt as number) || Date.now();
  return { id, userId: uid, priceHistory: [], ...data, createdAt, updatedAt } as unknown as SavedItem;
}

export async function listSavedItems(uid: string): Promise<SavedItem[]> {
  const q = query(itemsCol(uid), orderBy("name", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => serialize(d.id, uid, d.data()));
}

export async function createSavedItem(
  uid: string,
  input: { name: string; category: string; defaultUnit: Unit; lastPrice: number; store?: string }
): Promise<string> {
  const today = new Date().toISOString().slice(0, 10);
  const ref = await addDoc(itemsCol(uid), {
    name: input.name.trim(),
    category: input.category,
    defaultUnit: input.defaultUnit,
    lastPrice: input.lastPrice,
    priceHistory: [{ date: today, price: input.lastPrice, store: input.store || "" }],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateSavedItem(uid: string, id: string, input: Partial<SavedItem>): Promise<void> {
  await updateDoc(itemDoc(uid, id), { ...input, updatedAt: serverTimestamp() });
}

/** Called whenever an item is purchased again, to keep price history + lastPrice fresh. */
export async function recordItemPurchase(
  uid: string,
  id: string,
  price: number,
  store: string,
  date: string
): Promise<void> {
  await updateDoc(itemDoc(uid, id), {
    lastPrice: price,
    priceHistory: arrayUnion({ date, price, store }),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSavedItem(uid: string, id: string): Promise<void> {
  await deleteDoc(itemDoc(uid, id));
}
