// Keeps an unfinished new trip in this browser, so a refresh, a closed tab or
// a wrong tap never costs someone the bill they were typing in.
import { useEffect, useRef } from "react";

const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const keyFor = (uid: string) => `shoptrack:draft:new-trip:${uid}`;

export interface StoredDraft<T> {
  data: T;
  updatedAt: number;
}

export function readDraft<T>(uid: string | undefined): StoredDraft<T> | null {
  if (!uid) return null;
  try {
    const raw = window.localStorage.getItem(keyFor(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraft<T>;
    if (!parsed?.data || Date.now() - parsed.updatedAt > MAX_AGE) {
      window.localStorage.removeItem(keyFor(uid));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearDraft(uid: string | undefined) {
  if (!uid) return;
  try {
    window.localStorage.removeItem(keyFor(uid));
  } catch {
    /* ignore */
  }
}

/** Saves `data` shortly after it stops changing, and straight away if the page is closed or left. */
export function useDraftAutosave<T>(uid: string | undefined, enabled: boolean, data: T, isEmpty: boolean) {
  const write = useRef(() => {});
  const serialised = JSON.stringify(data);

  useEffect(() => {
    write.current = () => {
      if (!uid || !enabled) return;
      if (isEmpty) {
        clearDraft(uid);
        return;
      }
      try {
        window.localStorage.setItem(keyFor(uid), `{"data":${serialised},"updatedAt":${Date.now()}}`);
      } catch {
        /* storage full or blocked: the form still works, it just isn't backed up */
      }
    };
    if (!enabled) return;
    const id = window.setTimeout(() => write.current(), 500);
    return () => window.clearTimeout(id);
  }, [uid, enabled, isEmpty, serialised]);

  useEffect(() => {
    const flush = () => write.current();
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);
}
