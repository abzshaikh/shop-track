import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "../firebase/config";
import type { ShoppingTrip } from "../types";

// All shopping data lives under /users/{uid}/... so Firestore security rules
// can enforce ownership with a single `request.auth.uid == uid` check, and a
// user physically cannot query another user's collection.
const tripsCol = (uid: string) => collection(db, "users", uid, "trips");
const tripDoc = (uid: string, tripId: string) => doc(db, "users", uid, "trips", tripId);

type TripInput = Omit<ShoppingTrip, "id" | "userId" | "createdAt" | "updatedAt">;

function serialize(id: string, userId: string, data: Record<string, unknown>): ShoppingTrip {
  const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : (data.createdAt as number) || Date.now();
  const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : (data.updatedAt as number) || Date.now();
  return { id, userId, ...data, createdAt, updatedAt } as ShoppingTrip;
}

export async function listTrips(uid: string): Promise<ShoppingTrip[]> {
  const q = query(tripsCol(uid), orderBy("shoppingDate", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => serialize(d.id, uid, d.data()));
}

export async function getTrip(uid: string, tripId: string): Promise<ShoppingTrip | null> {
  const snap = await getDoc(tripDoc(uid, tripId));
  if (!snap.exists()) return null;
  return serialize(snap.id, uid, snap.data());
}

export async function createTrip(uid: string, input: TripInput): Promise<string> {
  const ref = await addDoc(tripsCol(uid), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateTrip(uid: string, tripId: string, input: Partial<TripInput>): Promise<void> {
  await updateDoc(tripDoc(uid, tripId), {
    ...input,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteTrip(uid: string, tripId: string): Promise<void> {
  await deleteDoc(tripDoc(uid, tripId));
}
