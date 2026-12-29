// Post-deploy smoke check: the home page loads, one lesson renders, one quiz page renders.
// Each check retries inside a 60 second budget, because GitHub Pages can take a moment
// to serve a new deploy. A check passes only on HTTP 200 plus markers from the static HTML
// that prove the right page rendered. Prints one line per check and exits 1 if any check fails.
// Uses the built-in fetch. No dependencies.
// Usage: node scripts/smoke-check.mjs <site base URL>
// Example: node scripts/smoke-check.mjs https://menokoog.github.io/classhuman-outpost9/
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Time one check may take, retries included. */
export const CHECK_BUDGET_MS = 60_000;

/** Pause between attempts inside one check's budget. */
export const RETRY_DELAY_MS = 5_000;

/**
 * The three checks. Paths are relative to the site base URL.
 * Markers come from the page components and are present before any script runs:
 * the home page h1 (SITE_NAME), the lesson page theme class and "Check yourself" heading id,
 * the practice exam h1 and the exam option label. The unit test holds the paths to the
 * route helpers and the course content, so a renamed lesson fails a test before a deploy.
 *
 * @type {ReadonlyArray<{ readonly name: string, readonly path: string, readonly markers: ReadonlyArray<string> }>}
 */
export const CHECKS = Object.freeze([
  { name: "home page", path: "", markers: ["<h1>Outpost 9</h1>"] },
  { name: "lesson page", path: "modules/pcep/lessons/pcep-1/", markers: ['class="theme t-pcep', '<h2 id="check">'] },
  { name: "quiz page", path: "modules/pcep/quizzes/exam/", markers: ["<h1>Practice exam</h1>", 'class="exam-option"'] },
]);

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);

/**
 * Validate the site base URL and return it with a trailing slash.
 * Accepts https, and http only for 127.0.0.1 or localhost.
 *
 * @param {unknown} value The raw command line argument.
 * @returns {URL}
 * @throws {TypeError} when the value is missing or is not a URL.
 * @throws {RangeError} when the URL is not allowed.
 */
export function parseBaseUrl(value) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError("Expected the site base URL as the one argument.");
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError(`"${value}" is not a URL.`);
  }
  const local = url.protocol === "http:" && LOCAL_HOSTS.has(url.hostname);
  if (url.protocol !== "https:" && !local) {
    throw new RangeError(`"${value}" must use https. Plain http is allowed only for 127.0.0.1 and localhost.`);
  }
  if (url.username !== "" || url.password !== "") {
    throw new RangeError("The site base URL must not carry a user name or password.");
  }
  if (url.search !== "" || url.hash !== "") {
    throw new RangeError("The site base URL must not carry a query or a fragment.");
  }
  if (!url.pathname.endsWith("/")) url.pathname = `${url.pathname}/`;
  return url;
}

/**
 * Judge one response. Pure, so it is tested without the network.
 *
 * @param {number} status The HTTP status.
 * @param {string} body The response body.
 * @param {ReadonlyArray<string>} markers Strings the HTML must contain.
 * @returns {{ ok: true } | { ok: false, reason: string }}
 */
export function evaluateResponse(status, body, markers) {
  if (status !== 200) return { ok: false, reason: `status ${status}, expected 200` };
  const missing = markers.filter((marker) => !body.includes(marker));
  if (missing.length > 0) {
    return { ok: false, reason: `status 200 but missing marker ${missing.map((marker) => JSON.stringify(marker)).join(", ")}` };
  }
  return { ok: true };
}

/** Say why a fetch call threw. An abort from the budget timer reads as a timeout. */
function describeFetchError(error, signal) {
  if (signal.aborted) return "no response before the time budget ran out";
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : null;
  const code = cause && "code" in cause && typeof cause.code === "string" ? `${cause.code}: ` : "";
  const message = cause?.message ?? (error instanceof Error ? error.message : String(error));
  return `request failed (${code}${message})`;
}

/** One attempt: fetch the page and judge it. Never throws. The budget timer aborts a slow request or body. */
async function attempt(url, markers, fetchImpl, timeoutMs) {
  const signal = AbortSignal.timeout(Math.max(1, timeoutMs));
  try {
    const response = await fetchImpl(url, { redirect: "follow", cache: "no-store", signal });
    return evaluateResponse(response.status, await response.text(), markers);
  } catch (error) {
    return { ok: false, reason: describeFetchError(error, signal) };
  }
}

/**
 * Run one check, retrying until it passes or its budget runs out.
 *
 * @param {{ readonly name: string, readonly path: string, readonly markers: ReadonlyArray<string> }} check
 * @param {URL} baseUrl From parseBaseUrl.
 * @param {{ fetch?: typeof fetch, budgetMs?: number, retryDelayMs?: number, now?: () => number, sleep?: (ms: number) => Promise<void> }} [options]
 *   Injection points for tests.
 * @returns {Promise<{ name: string, url: string, ok: boolean, attempts: number, reason: string | null }>}
 */
export async function runCheck(check, baseUrl, options = {}) {
  const {
    fetch: fetchImpl = globalThis.fetch,
    budgetMs = CHECK_BUDGET_MS,
    retryDelayMs = RETRY_DELAY_MS,
    now = Date.now,
    sleep = (ms) => new Promise((done) => setTimeout(done, ms)),
  } = options;
  const url = new URL(check.path, baseUrl).href;
  const deadline = now() + budgetMs;
  let attempts = 0;
  let last = "no attempt was made";
  for (;;) {
    attempts += 1;
    const result = await attempt(url, check.markers, fetchImpl, deadline - now());
    if (result.ok) return { name: check.name, url, ok: true, attempts, reason: null };
    last = result.reason;
    const remaining = deadline - now();
    if (remaining <= 0) break;
    await sleep(Math.min(retryDelayMs, remaining));
    if (deadline - now() <= 0) break;
  }
  const seconds = Math.round(budgetMs / 100) / 10;
  const reason = `timed out after ${seconds} s and ${attempts} ${attempts === 1 ? "attempt" : "attempts"}. Last result: ${last}`;
  return { name: check.name, url, ok: false, attempts, reason };
}

/**
 * One output line for a finished check.
 *
 * @param {{ name: string, url: string, ok: boolean, attempts: number, reason: string | null }} result
 * @returns {string}
 */
export function formatResult(result) {
  return result.ok
    ? `smoke-check: PASS ${result.name} ${result.url} (attempt ${result.attempts})`
    : `smoke-check: FAIL ${result.name} ${result.url}: ${result.reason}`;
}

/**
 * Run every check in order and report. Returns the process exit code:
 * 0 when all pass, 1 when any check fails, 2 when the argument is bad.
 *
 * @param {ReadonlyArray<string>} args Command line arguments after the script name.
 * @param {{ fetch?: typeof fetch, budgetMs?: number, retryDelayMs?: number, now?: () => number, sleep?: (ms: number) => Promise<void>, log?: (line: string) => void, logError?: (line: string) => void }} [options]
 * @returns {Promise<number>}
 */
export async function main(args, options = {}) {
  const { log = console.log, logError = console.error, ...checkOptions } = options;
  let baseUrl;
  try {
    if (args.length !== 1) throw new TypeError("Expected the site base URL as the one argument.");
    baseUrl = parseBaseUrl(args[0]);
  } catch (error) {
    logError(`smoke-check: ${error instanceof Error ? error.message : String(error)}`);
    logError("Usage: node scripts/smoke-check.mjs <site base URL>");
    return 2;
  }
  let failed = 0;
  for (const check of CHECKS) {
    const result = await runCheck(check, baseUrl, checkOptions);
    if (result.ok) {
      log(formatResult(result));
    } else {
      failed += 1;
      logError(formatResult(result));
    }
  }
  if (failed > 0) {
    logError(`smoke-check: ${failed} of ${CHECKS.length} checks failed`);
    return 1;
  }
  log(`smoke-check: all ${CHECKS.length} checks passed`);
  return 0;
}

const invokedDirectly = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  process.exitCode = await main(process.argv.slice(2));
}
