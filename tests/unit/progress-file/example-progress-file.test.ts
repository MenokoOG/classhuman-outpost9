import { afterEach, describe, expect, it, vi } from "vitest";
import { toCourseIndex } from "@/content/course-index";
import { loadCourse } from "@/content/load-course";
import type { Course } from "@/content/types";
import { webCryptoSha256 } from "@/lib/sha256";
import { buildExampleProgressFile } from "@/progress-file/example-progress-file";
import { parseProgressFile } from "@/progress-file/parse-progress";

const course = loadCourse();
const read = async (text: string, from: Course = course) => {
  const hash = webCryptoSha256();
  if (!hash) throw new Error("no Web Crypto in this test run");
  return parseProgressFile(new TextEncoder().encode(text), { hash, course: toCourseIndex(from) });
};

const realTimeZone = process.env.TZ;

afterEach(() => {
  vi.unstubAllGlobals();
  if (realTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = realTimeZone;
});

describe("buildExampleProgressFile", () => {
  it("writes a file the course accepts, with one lesson done and one scored exam", async () => {
    const example = await buildExampleProgressFile(course, "1.2.3");
    expect(example.fileName).toBe("outpost9-progress-2026-12-29.md");
    expect(example.text).toContain("appVersion: 1.2.3");
    expect(example.text).toContain("exportedAt: 2026-12-29T12:00:00.000Z");
    const parsed = await read(example.text);
    if (!parsed.ok) throw new Error(parsed.error.code);
    expect(parsed.state.courseId).toBe(course.id);
    expect(parsed.state.completedLessons).toHaveLength(1);
    expect(parsed.state.quizResults).toHaveLength(1);
    expect(Object.keys(parsed.state.quizResults[0]?.answers ?? {})).toHaveLength(2);
  });

  it("writes the same file on every build", async () => {
    expect(await buildExampleProgressFile(course, "1.2.3")).toEqual(await buildExampleProgressFile(course, "1.2.3"));
  });

  it("stays short enough to read on the page", async () => {
    expect((await buildExampleProgressFile(course, "1.2.3")).text.split("\n").length).toBeLessThan(40);
  });

  it("names the file by the UTC date in every time zone", async () => {
    // At 12:00 UTC the local date is the day after in Kiritimati (UTC+14) and the same day in Pago Pago (UTC-11).
    for (const timeZone of ["Pacific/Kiritimati", "Pacific/Pago_Pago", "UTC"]) {
      process.env.TZ = timeZone;
      expect(new Date(2026, 0, 1).getTimezoneOffset(), timeZone).toBe({ "Pacific/Kiritimati": -840, "Pacific/Pago_Pago": 660, UTC: 0 }[timeZone]);
      vi.resetModules();
      const fresh = await import("@/progress-file/example-progress-file");
      expect((await fresh.buildExampleProgressFile(course, "1.2.3")).fileName, timeZone).toBe("outpost9-progress-2026-12-29.md");
    }
  });

  it("fails the build when there is no SHA-256", async () => {
    vi.stubGlobal("crypto", {});
    await expect(buildExampleProgressFile(course, "1.2.3")).rejects.toThrow(/needs SHA-256 from Web Crypto/);
  });

  it("fails the build when the example does not read back", async () => {
    await expect(buildExampleProgressFile(course, "not-a-version")).rejects.toThrow(/does not read back: [A-Z_]+$/);
  });

  it("fails the build when the course has no practice exam to show", async () => {
    const noExams: Course = { ...course, modules: course.modules.map((courseModule) => ({ ...courseModule, exam: null })) };
    await expect(buildExampleProgressFile(noExams, "1.2.3")).rejects.toThrow(/needs a track/);
  });
});
