import { describe, expect, it } from "vitest";
import { buildExampleProgressFile } from "@/app/how-it-works/example-progress-file";
import { toCourseIndex } from "@/content/course-index";
import { loadCourse } from "@/content/load-course";
import type { Course } from "@/content/types";
import { webCryptoSha256 } from "@/lib/sha256";
import { parseProgressFile } from "@/progress-file/parse-progress";

const course = loadCourse();
const read = async (text: string, from: Course = course) => {
  const hash = webCryptoSha256();
  if (!hash) throw new Error("no Web Crypto in this test run");
  return parseProgressFile(new TextEncoder().encode(text), { hash, course: toCourseIndex(from) });
};

describe("buildExampleProgressFile", () => {
  it("writes a file the course accepts, with one lesson done and one scored exam", async () => {
    const example = await buildExampleProgressFile(course, "1.2.3");
    expect(example.fileName).toMatch(/^outpost9-progress-\d{4}-\d{2}-\d{2}\.md$/);
    expect(example.text).toContain("appVersion: 1.2.3");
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

  it("fails the build when the course has no practice exam to show", async () => {
    const noExams: Course = { ...course, modules: course.modules.map((courseModule) => ({ ...courseModule, exam: null })) };
    await expect(buildExampleProgressFile(noExams, "1.2.3")).rejects.toThrow(/needs a track/);
  });
});
