import { describe, expect, it } from "vitest";
import { toCourseIndex } from "@/content/course-index";
import { loadCourse } from "@/content/load-course";
import { examQuestions } from "@/progress/course-index";
import type { ProgressState } from "@/progress/progress-types";
import { MAX_FILE_BYTES } from "@/progress-file/progress-file-format";
import { parseProgressFile } from "@/progress-file/parse-progress";
import { progressFileName, serializeProgress } from "@/progress-file/serialize-progress";
import { bytes, COURSE, EMPTY, hash, serializeOptions, TYPICAL } from "../../fixtures/progress-samples";

const roundTrip = async (state: ProgressState, course = COURSE) =>
  parseProgressFile(bytes(await serializeProgress(state, serializeOptions)), { hash, course });

describe("progress file round trip (AT-2.2)", () => {
  it("returns an equal state for an empty state", async () => {
    expect(await roundTrip(EMPTY)).toEqual({ ok: true, state: EMPTY, exportedAt: "2026-12-29T12:00:00.000Z", appVersion: "0.1.0" });
  });

  it("returns an equal state for a typical state", async () => {
    const result = await roundTrip(TYPICAL);
    expect(result.ok && result.state).toEqual(TYPICAL);
  });

  it("returns an equal state for the largest state the real course allows, well under the size cap", async () => {
    const course = toCourseIndex(loadCourse());
    const state: ProgressState = {
      formatVersion: 1,
      courseId: course.id,
      courseVersion: course.version,
      completedLessons: course.modules.flatMap((courseModule) => courseModule.lessons.map((lesson) => lesson.id)).sort(),
      quizResults: course.modules
        .flatMap((courseModule) => (courseModule.examId === null ? [] : [courseModule.examId]))
        .sort()
        .map((quizId) => {
          const questions = [...(examQuestions(course, quizId) ?? [])];
          return {
            quizId, score: questions.length, total: questions.length, bestPercent: 100,
            answers: Object.fromEntries(questions.map(([id, count]) => [id, count - 1])),
            completedAt: "2026-12-29T10:15:30.000Z",
          };
        }),
    };
    expect(state.completedLessons).toHaveLength(51);
    expect(state.quizResults).toHaveLength(8);
    const text = await serializeProgress(state, serializeOptions);
    expect(bytes(text).byteLength).toBeLessThan(MAX_FILE_BYTES / 20);
    const result = await parseProgressFile(bytes(text), { hash, course });
    expect(result.ok && result.state).toEqual(state);
  });

  it("writes the documented layout", async () => {
    const text = await serializeProgress(TYPICAL, serializeOptions);
    expect(text.split("\n")).toEqual([
      "---",
      "format: outpost9-progress",
      "formatVersion: 1",
      "courseId: test-course",
      "courseVersion: 1.0.0",
      "appVersion: 0.1.0",
      "exportedAt: 2026-12-29T12:00:00.000Z",
      expect.stringMatching(/^checksum: sha256:[0-9a-f]{64}$/),
      "---",
      "",
      "# Outpost 9 progress",
      "",
      "> Your progress in the Outpost 9 Python course.",
      "> To use it, open the Progress page of the course and choose this file.",
      "> A file that was edited by hand is rejected.",
      "",
      "## Completed lessons",
      "",
      "- m-a: Lesson A",
      "- n-a: Lesson N",
      "",
      "## Quiz results",
      "",
      "### m-exam",
      "",
      "- score: 2",
      "- total: 3",
      "- bestPercent: 100",
      "- completedAt: 2026-12-29T10:15:30.000Z",
      "- answer m-a-q1: 0",
      "- answer m-a-q2: 3",
      "- answer m-b-q1: 2",
      "",
    ]);
  });

  it("flattens odd spacing in a title and names a lesson the course no longer has", async () => {
    const text = await serializeProgress({ ...EMPTY, completedLessons: ["m-b", "old-1"] }, serializeOptions);
    expect(text).toContain("- m-b: Lesson B: with odd spacing\n- old-1: not in this version of the course\n");
  });

  it("accepts Windows line endings, a changed title and another order", async () => {
    const text = await serializeProgress(TYPICAL, serializeOptions);
    const edited = text
      .replace("- m-a: Lesson A\n- n-a: Lesson N", "- n-a: Renamed since\n- m-a: Anything: at all")
      .replace("- answer m-a-q1: 0\n- answer m-a-q2: 3", "- answer m-a-q2: 3\n- answer m-a-q1: 0")
      .replaceAll("\n", "\r\n");
    const result = await parseProgressFile(bytes(edited), { hash, course: COURSE });
    expect(result.ok && result.state).toEqual(TYPICAL);
  });

  it("names the file by the local date", () => {
    expect(progressFileName(new Date(2026, 0, 5, 23, 59))).toBe("outpost9-progress-2026-01-05.md");
    expect(progressFileName(new Date(2026, 11, 29))).toBe("outpost9-progress-2026-12-29.md");
  });
});
