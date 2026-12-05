/** Inputs mirrored in the URL query string so results can be bookmarked and shared. */

export function readParams(): URLSearchParams {
  return new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
}

/** A positive finite number from a query parameter, or null. */
export function numParam(p: URLSearchParams, key: string): number | null {
  const v = p.get(key);
  if (v === null || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Replace the query string without adding a history entry. */
export function writeParams(values: Record<string, string | number | null | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) {
    if (v !== null && v !== undefined && `${v}` !== "") p.set(k, `${v}`);
  }
  const qs = p.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
}
