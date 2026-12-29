import { describe, expect, it } from "vitest";
import { allLessons, examQuestions, examQuizId, questionId } from "@/progress/course-index";
import { findUnknownItems } from "@/progress/find-unknown-items";
import { COURSE, EMPTY, TYPICAL } from "../../fixtures/progress-samples";

describe("course index helpers", () => {
  it("names exams and questions by rule", () => {
    expect(examQuizId("pcep")).toBe("pcep-exam");
    expect(questionId("pcep-1", 3)).toBe("pcep-1-q3");
  });

  it("lists every lesson in course order", () => {
    expect(allLessons(COURSE).map((lesson) => lesson.id)).toEqual(["m-a", "m-b", "n-a"]);
  });

  it("maps an exam's question IDs to their option counts", () => {
    expect([...(examQuestions(COURSE, "m-exam") ?? [])]).toEqual([["m-a-q1", 4], ["m-a-q2", 4], ["m-b-q1", 3]]);
    expect(examQuestions(COURSE, "n-exam")).toBeUndefined();
  });
});

describe("findUnknownItems", () => {
  it("finds nothing in a state the course fully knows", () => {
    expect(findUnknownItems(EMPTY, COURSE)).toEqual([]);
    expect(findUnknownItems(TYPICAL, COURSE)).toEqual([]);
  });

  it("lists unknown lessons, quizzes and questions, sorted, each once", () => {
    const result = TYPICAL.quizResults[0];
    if (!result) throw new Error("fixture has no result");
    const state = {
      ...TYPICAL,
      completedLessons: ["m-a", "z-gone", "old-1"],
      quizResults: [{ ...result, answers: { "m-a-q1": 0, "m-a-q9": 1, "n-a-q1": 0 } }, { ...result, quizId: "n-exam" }],
    };
    expect(findUnknownItems(state, COURSE)).toEqual(["m-a-q9", "n-a-q1", "n-exam", "old-1", "z-gone"]);
  });
});
