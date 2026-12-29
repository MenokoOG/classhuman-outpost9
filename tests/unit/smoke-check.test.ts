import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { getLesson, getModule } from "@/content/load-course";
import { examPath, homePath, lessonPath } from "@/lib/routes";
import { SITE_NAME } from "@/lib/site-config";

interface Check {
  readonly name: string;
  readonly path: string;
  readonly markers: readonly string[];
}

interface CheckResult {
  readonly name: string;
  readonly url: string;
  readonly ok: boolean;
  readonly attempts: number;
  readonly reason: string | null;
}

type FetchLike = (url: string, init: { signal: AbortSignal }) => Promise<{ status: number; text: () => Promise<string> }>;

interface Options {
  readonly fetch?: FetchLike;
  readonly budgetMs?: number;
  readonly retryDelayMs?: number;
  readonly log?: (line: string) => void;
  readonly logError?: (line: string) => void;
  readonly expectedVersion?: string | null;
}

/** The script's exports. It is plain JavaScript, so its shape is written down here. */
interface SmokeCheck {
  readonly CHECK_BUDGET_MS: number;
  readonly CHECKS: readonly Check[];
  readonly USAGE: string;
  parseBaseUrl(value: unknown): URL;
  parseExpectedVersion(value: unknown): string;
  parseArgs(args: readonly string[]): { baseUrl: URL; expectedVersion: string | null };
  evaluateResponse(status: number, body: string, markers: readonly string[], expectedVersion?: string | null): { ok: boolean; reason?: string };
  isInvokedDirectly(invokedPath: string | undefined, moduleUrl: string): boolean;
  runCheck(check: Check, baseUrl: URL, options?: Options): Promise<CheckResult>;
  formatResult(result: CheckResult): string;
  main(args: readonly string[], options?: Options): Promise<number>;
}

// Loaded by URL because the project does not type-check JavaScript files.
const scriptUrl = new URL("../../scripts/smoke-check.mjs", import.meta.url).href;
const smoke = (await import(/* @vite-ignore */ scriptUrl)) as SmokeCheck;

const BASE = new URL("https://example.test/site/");
const QUICK = { budgetMs: 40, retryDelayMs: 5 };

const check = (name: string): Check => {
  const found = smoke.CHECKS.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`No check named ${name}`);
  return found;
};

const page = (markers: readonly string[]): string => `<html><body>${markers.join(" ")}</body></html>`;

/** A fetch that answers each call from a list. The last answer repeats. */
function fakeFetch(answers: ReadonlyArray<{ status: number; body: string }>) {
  const calls: string[] = [];
  const fetch: FetchLike = async (url) => {
    calls.push(url);
    const answer = answers[Math.min(calls.length - 1, answers.length - 1)];
    if (!answer) throw new Error("fakeFetch needs at least one answer");
    return { status: answer.status, text: async () => answer.body };
  };
  return { fetch, calls };
}

/** The version as the built page carries it: inside inline script data, with escaped quotes. */
const versionPayload = (version: string): string =>
  String.raw`<script>self.__next_f.push([1,"{\"course\":{\"version\":\"9.9.9\"},\"appVersion\":\"${version}\",\"children\":\"$L5\"}"])</script>`;

/** A fetch that serves every check's own page with the given release version, as a healthy site does. */
const siteAt = (version: string): FetchLike => async (url) => {
  const match = smoke.CHECKS.find((candidate) => new URL(candidate.path, BASE).href === url);
  return match
    ? { status: 200, text: async () => page([...match.markers, versionPayload(version)]) }
    : { status: 404, text: async () => "Not found" };
};
const healthyFetch = siteAt("1.0.0");

describe("smoke check targets", () => {
  it("has the three ruled checks with a 60 second budget each", () => {
    expect(smoke.CHECKS.map((candidate) => candidate.name)).toEqual(["home page", "lesson page", "quiz page"]);
    expect(smoke.CHECK_BUDGET_MS).toBe(60_000);
  });

  it("points at routes that exist in the course", () => {
    const lesson = getLesson("pcep", "pcep-1");
    expect(getModule("pcep").exam).not.toBeNull();
    expect(`/${check("home page").path}`).toBe(homePath());
    expect(`/${check("lesson page").path}`).toBe(lessonPath("pcep", lesson.id));
    expect(`/${check("quiz page").path}`).toBe(examPath("pcep"));
  });

  it("looks for the site name on the home page and the module theme on the lesson page", () => {
    expect(check("home page").markers).toContain(`<h1>${SITE_NAME}</h1>`);
    expect(check("lesson page").markers).toContain('class="theme t-pcep');
  });
});

describe("parseBaseUrl", () => {
  it("accepts https and adds a trailing slash", () => {
    expect(smoke.parseBaseUrl("https://example.test/site").href).toBe("https://example.test/site/");
    expect(smoke.parseBaseUrl("https://example.test/site/").href).toBe("https://example.test/site/");
  });

  it("accepts plain http for local use only", () => {
    expect(smoke.parseBaseUrl("http://127.0.0.1:4174/site/").href).toBe("http://127.0.0.1:4174/site/");
    expect(smoke.parseBaseUrl("http://localhost:4174/site/").href).toBe("http://localhost:4174/site/");
    expect(() => smoke.parseBaseUrl("http://example.test/site/")).toThrow(RangeError);
  });

  it("rejects other schemes", () => {
    expect(() => smoke.parseBaseUrl("file:///etc/passwd")).toThrow(RangeError);
    expect(() => smoke.parseBaseUrl("ftp://example.test/")).toThrow(RangeError);
  });

  it("rejects a missing value and text that is not a URL", () => {
    expect(() => smoke.parseBaseUrl(undefined)).toThrow(TypeError);
    expect(() => smoke.parseBaseUrl("  ")).toThrow(TypeError);
    expect(() => smoke.parseBaseUrl("not a url")).toThrow(TypeError);
  });

  it("rejects credentials, a query and a fragment", () => {
    expect(() => smoke.parseBaseUrl("https://user:pass@example.test/")).toThrow(RangeError);
    expect(() => smoke.parseBaseUrl("https://example.test/?a=1")).toThrow(RangeError);
    expect(() => smoke.parseBaseUrl("https://example.test/#top")).toThrow(RangeError);
  });
});

describe("evaluateResponse", () => {
  it("passes on 200 with every marker", () => {
    expect(smoke.evaluateResponse(200, page(["<h1>A</h1>", "b"]), ["<h1>A</h1>", "b"])).toEqual({ ok: true });
  });

  it("fails on another status and names it", () => {
    expect(smoke.evaluateResponse(404, page(["<h1>A</h1>"]), ["<h1>A</h1>"])).toEqual({ ok: false, reason: "status 404, expected 200" });
  });

  it("fails on a missing marker and names it", () => {
    const result = smoke.evaluateResponse(200, page(["<h1>A</h1>"]), ["<h1>A</h1>", "<h2>B</h2>"]);
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("missing marker");
    expect(result.reason).toContain("<h2>B</h2>");
    expect(result.reason).not.toContain("<h1>A</h1>");
  });
});

describe("parseExpectedVersion and parseArgs", () => {
  it("accepts three numbers with dots", () => {
    expect(smoke.parseExpectedVersion("1.2.3")).toBe("1.2.3");
    expect(smoke.parseExpectedVersion("10.0.12")).toBe("10.0.12");
  });

  it("rejects anything else", () => {
    for (const bad of [undefined, "", "v1.2.3", "1.2", "1.2.3.4", "1.2.x", "1.2.3-rc.1", " 1.2.3", "1.2.3\n4.5.6"]) {
      expect(() => smoke.parseExpectedVersion(bad)).toThrow(TypeError);
    }
  });

  it("reads the base URL alone, or with an expected version", () => {
    expect(smoke.parseArgs([BASE.href])).toEqual({ baseUrl: BASE, expectedVersion: null });
    expect(smoke.parseArgs([BASE.href, "--expect-version", "1.2.3"])).toEqual({ baseUrl: BASE, expectedVersion: "1.2.3" });
  });

  it("rejects an unknown flag, a flag with no value and a flag before the URL", () => {
    expect(() => smoke.parseArgs([BASE.href, "--version", "1.2.3"])).toThrow(TypeError);
    expect(() => smoke.parseArgs([BASE.href, "--expect-version"])).toThrow(/needs a version of the form 1\.2\.3/);
    expect(() => smoke.parseArgs(["--expect-version", "1.2.3", BASE.href])).toThrow(TypeError);
  });
});

describe("evaluateResponse with an expected version", () => {
  const markers = ["<h1>A</h1>"];

  it("passes when the page carries that version, with escaped or plain quotes", () => {
    expect(smoke.evaluateResponse(200, page([...markers, versionPayload("1.2.3")]), markers, "1.2.3")).toEqual({ ok: true });
    expect(smoke.evaluateResponse(200, page([...markers, '"appVersion":"1.2.3"']), markers, "1.2.3")).toEqual({ ok: true });
  });

  it("fails on a stale version and names both versions", () => {
    expect(smoke.evaluateResponse(200, page([...markers, versionPayload("1.2.2")]), markers, "1.2.3")).toEqual({
      ok: false,
      reason: 'status 200 but the page carries version "1.2.2", expected version 1.2.3',
    });
  });

  it("does not take the course version for the release version", () => {
    const result = smoke.evaluateResponse(200, page([...markers, versionPayload("1.0.0")]), markers, "9.9.9");
    expect(result.ok).toBe(false);
  });

  it("fails when the page carries no version", () => {
    expect(smoke.evaluateResponse(200, page(markers), markers, "1.2.3")).toEqual({
      ok: false,
      reason: "status 200 but the page carries no version, expected version 1.2.3",
    });
  });

  it("ignores the version when none is expected", () => {
    expect(smoke.evaluateResponse(200, page(markers), markers)).toEqual({ ok: true });
    expect(smoke.evaluateResponse(200, page(markers), markers, null)).toEqual({ ok: true });
  });
});

describe("isInvokedDirectly", () => {
  const scriptPath = fileURLToPath(scriptUrl);

  it("is true for the script's own path and false for another file or none", () => {
    expect(smoke.isInvokedDirectly(scriptPath, scriptUrl)).toBe(true);
    expect(smoke.isInvokedDirectly(fileURLToPath(import.meta.url), scriptUrl)).toBe(false);
    expect(smoke.isInvokedDirectly(undefined, scriptUrl)).toBe(false);
    expect(smoke.isInvokedDirectly(join(tmpdir(), "no-such-file.mjs"), scriptUrl)).toBe(false);
  });

  it("is true when the script is reached through a symlink", () => {
    const directory = mkdtempSync(join(tmpdir(), "smoke-check-"));
    try {
      const link = join(directory, "linked.mjs");
      symlinkSync(scriptPath, link);
      expect(smoke.isInvokedDirectly(link, scriptUrl)).toBe(true);
      const linkedDirectory = join(directory, "scripts");
      symlinkSync(join(scriptPath, ".."), linkedDirectory);
      expect(smoke.isInvokedDirectly(join(linkedDirectory, "smoke-check.mjs"), scriptUrl)).toBe(true);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe("runCheck", () => {
  it("passes on the first good response", async () => {
    const lesson = check("lesson page");
    const { fetch, calls } = fakeFetch([{ status: 200, body: page(lesson.markers) }]);
    const result = await smoke.runCheck(lesson, BASE, { fetch, ...QUICK });
    expect(result).toEqual({
      name: "lesson page", url: "https://example.test/site/modules/pcep/lessons/pcep-1/", ok: true, attempts: 1, reason: null,
    });
    expect(calls).toEqual(["https://example.test/site/modules/pcep/lessons/pcep-1/"]);
  });

  it("retries inside the budget until the new deploy is served", async () => {
    const home = check("home page");
    const { fetch } = fakeFetch([{ status: 404, body: "Not found" }, { status: 200, body: page(home.markers) }]);
    const result = await smoke.runCheck(home, BASE, { fetch, budgetMs: 2_000, retryDelayMs: 1 });
    expect(result.ok).toBe(true);
    expect(result.attempts).toBe(2);
  });

  it("fails with the status when the page never returns 200", async () => {
    const { fetch } = fakeFetch([{ status: 503, body: "" }]);
    const result = await smoke.runCheck(check("home page"), BASE, { fetch, ...QUICK });
    expect(result.ok).toBe(false);
    expect(result.attempts).toBeGreaterThan(1);
    expect(result.reason).toContain("timed out after");
    expect(result.reason).toContain("status 503, expected 200");
  });

  it("fails with the marker when the wrong page comes back", async () => {
    const { fetch } = fakeFetch([{ status: 200, body: page(["<h1>Page not found</h1>"]) }]);
    const result = await smoke.runCheck(check("quiz page"), BASE, { fetch, ...QUICK });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("missing marker");
    expect(result.reason).toContain("Practice exam");
  });

  it("times out a request that never answers", async () => {
    const hanging: FetchLike = (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(init.signal.reason));
      });
    const started = Date.now();
    const result = await smoke.runCheck(check("home page"), BASE, { fetch: hanging, ...QUICK });
    expect(result.ok).toBe(false);
    expect(result.attempts).toBe(1);
    expect(result.reason).toContain("no response before the time budget ran out");
    expect(Date.now() - started).toBeLessThan(2_000);
  });

  it("surfaces a network error with its code", async () => {
    const refused: FetchLike = async () => {
      throw new TypeError("fetch failed", { cause: Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:9"), { code: "ECONNREFUSED" }) });
    };
    const result = await smoke.runCheck(check("home page"), BASE, { fetch: refused, ...QUICK });
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("request failed (ECONNREFUSED: connect ECONNREFUSED 127.0.0.1:9)");
  });
});

describe("main", () => {
  function logs() {
    const log = vi.fn<(line: string) => void>();
    const logError = vi.fn<(line: string) => void>();
    return { log, logError };
  }

  it("prints one line per check and returns 0 when all pass", async () => {
    const { log, logError } = logs();
    const code = await smoke.main([BASE.href], { fetch: healthyFetch, ...QUICK, log, logError });
    expect(code).toBe(0);
    expect(logError).not.toHaveBeenCalled();
    expect(log.mock.calls.map(([line]) => line)).toEqual([
      "smoke-check: PASS home page https://example.test/site/ (attempt 1)",
      "smoke-check: PASS lesson page https://example.test/site/modules/pcep/lessons/pcep-1/ (attempt 1)",
      "smoke-check: PASS quiz page https://example.test/site/modules/pcep/quizzes/exam/ (attempt 1)",
      "smoke-check: all 3 checks passed",
    ]);
  });

  it("returns 1 and names the failed check, and still runs the others", async () => {
    const { log, logError } = logs();
    const lessonUrl = new URL(check("lesson page").path, BASE).href;
    const fetch: FetchLike = async (url, init) => (url === lessonUrl ? { status: 500, text: async () => "" } : healthyFetch(url, init));
    const code = await smoke.main([BASE.href], { fetch, ...QUICK, log, logError });
    expect(code).toBe(1);
    expect(log).toHaveBeenCalledTimes(2);
    const errors = logError.mock.calls.map(([line]) => line);
    expect(errors[0]).toMatch(/^smoke-check: FAIL lesson page https:\/\/example\.test\/site\/modules\/pcep\/lessons\/pcep-1\/: timed out/);
    expect(errors[0]).toContain("status 500, expected 200");
    expect(errors[1]).toBe("smoke-check: 1 of 3 checks failed");
  });

  it("returns 0 when the home page carries the expected version", async () => {
    const { log, logError } = logs();
    const code = await smoke.main([BASE.href, "--expect-version", "1.2.3"], { fetch: siteAt("1.2.3"), ...QUICK, log, logError });
    expect(code).toBe(0);
    expect(logError).not.toHaveBeenCalled();
    expect(log).toHaveBeenLastCalledWith("smoke-check: all 3 checks passed");
  });

  it("returns 1 when an older release is still served, and says which version it found", async () => {
    const { log, logError } = logs();
    const code = await smoke.main([BASE.href, "--expect-version", "1.2.3"], { fetch: siteAt("1.2.2"), ...QUICK, log, logError });
    expect(code).toBe(1);
    expect(log).toHaveBeenCalledTimes(2);
    const errors = logError.mock.calls.map(([line]) => line);
    expect(errors[0]).toMatch(/^smoke-check: FAIL home page https:\/\/example\.test\/site\/: timed out/);
    expect(errors[0]).toContain('the page carries version "1.2.2", expected version 1.2.3');
    expect(errors[1]).toBe("smoke-check: 1 of 3 checks failed");
  });

  it("checks the version on the home page only", async () => {
    const homeUrl = new URL(check("home page").path, BASE).href;
    const fetch: FetchLike = async (url, init) => (url === homeUrl ? siteAt("1.2.3")(url, init) : siteAt("0.0.1")(url, init));
    const { log, logError } = logs();
    expect(await smoke.main([BASE.href, "--expect-version", "1.2.3"], { fetch, ...QUICK, log, logError })).toBe(0);
  });

  it("returns 2 on a bad argument and makes no request", async () => {
    const fetch = vi.fn<FetchLike>();
    const badArguments = [
      [],
      ["http://example.test/"],
      ["https://a.test/", "https://b.test/"],
      ["nope"],
      [BASE.href, "--expect-version"],
      [BASE.href, "--expect-version", "v1.2.3"],
      [BASE.href, "--expect-version", "1.2"],
      [BASE.href, "--expect-version", "latest"],
      [BASE.href, "--expect-version", "1.2.3", "extra"],
      [BASE.href, "--other", "1.2.3"],
    ];
    for (const args of badArguments) {
      const { log, logError } = logs();
      expect(await smoke.main(args, { fetch, log, logError })).toBe(2);
      expect(logError).toHaveBeenCalledWith(smoke.USAGE);
      expect(log).not.toHaveBeenCalled();
    }
    expect(fetch).not.toHaveBeenCalled();
    expect(smoke.USAGE).toBe("Usage: node scripts/smoke-check.mjs <site base URL> [--expect-version 1.2.3]");
  });

  it("names the bad version in the message", async () => {
    const { log, logError } = logs();
    expect(await smoke.main([BASE.href, "--expect-version", "v1.2.3"], { log, logError })).toBe(2);
    expect(logError).toHaveBeenCalledWith('smoke-check: --expect-version needs a version of the form 1.2.3, got "v1.2.3".');
  });
});
