/**
 * Site-wide constants. This is the one place the base path is written down.
 *
 * GitHub Pages serves a project site under the repository name, so every
 * route and asset lives below BASE_PATH.
 */
export const SITE_NAME = "Outpost 9";

export const BASE_PATH = "/classhuman-outpost9";

/**
 * Prefix an app-relative path with the base path, for the few places
 * next/link does not do it (plain anchors, the service worker, the manifest).
 *
 * @throws RangeError when the path does not start with a single slash.
 */
export function withBasePath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new RangeError(`Expected an app-relative path starting with "/", got "${path}"`);
  }
  return path === "/" ? `${BASE_PATH}/` : `${BASE_PATH}${path}`;
}
