/**
 * The one place the app writes to the console about a failure at a unit
 * boundary. An entry holds the unit, the route and an error code, and
 * nothing else: no quiz answers, no file contents, no error message text.
 * Nothing is sent anywhere.
 */
export type BoundaryUnit = "content" | "quiz" | "progress" | "progress-file" | "offline";

export interface BoundaryLogEntry {
  readonly unit: BoundaryUnit;
  readonly route: string;
  readonly code: string;
}

const SAFE_CODE = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;

/** A code for a thrown value: the error's class name, never its message. */
export function errorCode(error: unknown): string {
  return error instanceof Error && SAFE_CODE.test(error.name) ? error.name : "UNKNOWN";
}

/** The path of the current page, without the query or the fragment. */
function currentRoute(): string {
  return typeof window === "undefined" ? "(build)" : window.location.pathname;
}

export function logBoundaryError(unit: BoundaryUnit, code: string, route: string = currentRoute()): BoundaryLogEntry {
  const entry: BoundaryLogEntry = { unit, route, code: SAFE_CODE.test(code) ? code : "UNKNOWN" };
  console.error("[outpost9]", entry);
  return entry;
}
