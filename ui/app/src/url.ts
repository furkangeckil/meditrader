// View state lives in the URL so a view can be shared as a link. Each part of the app owns its own keys.
import { useEffect, useState } from "react";

const initial = new URLSearchParams(location.search);
const used = new Set<string>();

/** Value given in the URL at page load, for the first component that mounts with it; later mounts get null.
 * Safe under StrictMode (the initializer may run twice; the key is marked used only after mount). */
export function useInitial(key: string): string | null {
  const [v] = useState(() => (used.has(key) ? null : initial.get(key)));
  useEffect(() => {
    used.add(key);
  }, [key]);
  return v;
}

/** Value at page load, read-only. */
export function peekInitial(key: string): string | null {
  return initial.get(key);
}

/** Sets (or, for null/empty, removes) the given keys and leaves the rest alone. */
export function updateQuery(part: Record<string, string | null | undefined>) {
  const q = new URLSearchParams(location.search);
  for (const [k, v] of Object.entries(part)) {
    if (v === null || v === undefined || v === "") q.delete(k);
    else q.set(k, v);
  }
  history.replaceState(null, "", "?" + q.toString());
}
