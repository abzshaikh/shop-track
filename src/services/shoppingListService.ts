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
} from "firebase/firestore";
import { db } from "../firebase/config";
import type { ShoppingList } from "../types";

const listsCol = (uid: string) => collection(db, "users", uid, "shoppingLists");
const listDoc = (uid: string, id: string) => doc(db, "users", uid, "shoppingLists", id);

function serialize(id: string, uid: string, data: Record<string, unknown>): ShoppingList {
  const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : (data.createdAt as number) || Date.now();
  const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : (data.updatedAt as number) || Date.now();
  return { id, userId: uid, ...data, createdAt, updatedAt } as ShoppingList;
}

export async function listShoppingLists(uid: string): Promise<ShoppingList[]> {
  const q = query(listsCol(uid), orderBy("updatedAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => serialize(d.id, uid, d.data()));
}

export async function createShoppingList(
  uid: string,
  input: Omit<ShoppingList, "id" | "userId" | "createdAt" | "updatedAt">
): Promise<string> {
  const ref = await addDoc(listsCol(uid), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateShoppingList(
  uid: string,
  id: string,
  input: Partial<Omit<ShoppingList, "id" | "userId">>
): Promise<void> {
  await updateDoc(listDoc(uid, id), { ...input, updatedAt: serverTimestamp() });
}

export async function deleteShoppingList(uid: string, id: string): Promise<void> {
  await deleteDoc(listDoc(uid, id));
}
