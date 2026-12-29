import { describe, expect, it } from "vitest";
import { ContentError } from "@/content/content-errors";
import { toCourseIndex } from "@/content/course-index";
import { loadCourse } from "@/content/load-course";
import type { Course } from "@/content/types";

describe("toCourseIndex", () => {
  const course = loadCourse();

  it("indexes the real course", () => {
    const index = toCourseIndex(course);
    expect(index.id).toBe("outpost9-python");
    expect(index.modules.map((courseModule) => courseModule.examId)).toEqual([
      "pcep-exam", "pcap-exam", "pcat-exam", "pcea-exam", "pcad-exam", "pcei-exam", "pcpp1-exam", "pcpp2-exam", null,
    ]);
    const lessons = index.modules.flatMap((courseModule) => courseModule.lessons);
    expect(lessons).toHaveLength(51);
    expect(lessons.flatMap((lesson) => lesson.optionCounts)).toHaveLength(317);
    expect(lessons[0]).toEqual({ id: "pcep-1", title: course.modules[0]?.lessons[0]?.title, optionCounts: expect.arrayContaining([4]) as number[] });
  });

  it("fails the build when a question ID breaks the naming rule", () => {
    const first = course.modules[0];
    const quiz = first?.quizzes[0];
    const question = quiz?.questions[0];
    if (!first || !quiz || !question) throw new Error("course has no first question");
    const broken: Course = {
      ...course,
      modules: [{ ...first, quizzes: [{ ...quiz, questions: [{ ...question, id: "renamed" }] }] }],
    };
    expect(() => toCourseIndex(broken)).toThrow(ContentError);
  });

  it("gives a lesson with no quiz an empty question list", () => {
    const first = course.modules[0];
    if (!first) throw new Error("course has no module");
    const index = toCourseIndex({ ...course, modules: [{ ...first, quizzes: [] }] });
    expect(index.modules[0]?.lessons[0]?.optionCounts).toEqual([]);
  });
});
