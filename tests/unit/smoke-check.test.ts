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
}

/** The script's exports. It is plain JavaScript, so its shape is written down here. */
interface SmokeCheck {
  readonly CHECK_BUDGET_MS: number;
  readonly CHECKS: readonly Check[];
  parseBaseUrl(value: unknown): URL;
  evaluateResponse(status: number, body: string, markers: readonly string[]): { ok: boolean; reason?: string };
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

/** A fetch that serves every check's own page, as a healthy site does. */
const healthyFetch: FetchLike = async (url) => {
  const match = smoke.CHECKS.find((candidate) => new URL(candidate.path, BASE).href === url);
  return match ? { status: 200, text: async () => page(match.markers) } : { status: 404, text: async () => "Not found" };
};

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

  it("returns 2 on a bad argument and makes no request", async () => {
    const fetch = vi.fn<FetchLike>();
    for (const args of [[], ["http://example.test/"], ["https://a.test/", "https://b.test/"], ["nope"]]) {
      const { log, logError } = logs();
      expect(await smoke.main(args, { fetch, log, logError })).toBe(2);
      expect(logError).toHaveBeenCalledWith("Usage: node scripts/smoke-check.mjs <site base URL>");
      expect(log).not.toHaveBeenCalled();
    }
    expect(fetch).not.toHaveBeenCalled();
  });
});
