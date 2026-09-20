import { collection, doc, addDoc, deleteDoc, getDocs, query, orderBy, serverTimestamp, Timestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import type { Category } from "../types";
import { DEFAULT_CATEGORIES } from "../types";

const catsCol = (uid: string) => collection(db, "users", uid, "categories");

export async function listCategories(uid: string): Promise<Category[]> {
  const q = query(catsCol(uid), orderBy("name", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
    return { id: d.id, userId: uid, ...data, createdAt } as Category;
  });
}

export async function ensureDefaultCategories(uid: string): Promise<Category[]> {
  const existing = await listCategories(uid);
  if (existing.length > 0) return existing;
  const created: Category[] = [];
  for (const name of DEFAULT_CATEGORIES) {
    const ref = await addDoc(catsCol(uid), { name, isDefault: true, createdAt: serverTimestamp() });
    created.push({ id: ref.id, userId: uid, name, isDefault: true, createdAt: Date.now() });
  }
  return created;
}

export async function createCategory(uid: string, name: string): Promise<string> {
  const ref = await addDoc(catsCol(uid), { name: name.trim(), isDefault: false, createdAt: serverTimestamp() });
  return ref.id;
}

export async function deleteCategory(uid: string, categoryId: string): Promise<void> {
  await deleteDoc(doc(db, "users", uid, "categories", categoryId));
}
