import { describe, expect, it } from "vitest";
import { scoreByGroup, scoreQuiz, type ScorableQuestion } from "@/quiz/score-quiz";

const questions: ScorableQuestion[] = [
  { id: "a-q1", correctIndex: 0, groupId: "a" },
  { id: "a-q2", correctIndex: 2, groupId: "a" },
  { id: "b-q1", correctIndex: 1, groupId: "b" },
];

describe("scoreQuiz", () => {
  it("scores all correct", () => {
    const result = scoreQuiz(questions, { "a-q1": 0, "a-q2": 2, "b-q1": 1 });
    expect(result).toMatchObject({ score: 3, total: 3, percent: 100, unanswered: [] });
    expect(result.results).toEqual({ "a-q1": "correct", "a-q2": "correct", "b-q1": "correct" });
  });

  it("scores all wrong", () => {
    const result = scoreQuiz(questions, { "a-q1": 1, "a-q2": 0, "b-q1": 3 });
    expect(result).toMatchObject({ score: 0, total: 3, percent: 0, unanswered: [] });
    expect(Object.values(result.results)).toEqual(["wrong", "wrong", "wrong"]);
  });

  it("scores a partial result and rounds the percent", () => {
    expect(scoreQuiz(questions, { "a-q1": 0, "a-q2": 0, "b-q1": 1 })).toMatchObject({ score: 2, percent: 67 });
    expect(scoreQuiz(questions, { "a-q1": 0, "a-q2": 0, "b-q1": 0 })).toMatchObject({ score: 1, percent: 33 });
  });

  it("counts unanswered questions as not correct and lists them", () => {
    const result = scoreQuiz(questions, { "a-q2": 2 });
    expect(result).toMatchObject({ score: 1, total: 3, percent: 33, unanswered: ["a-q1", "b-q1"] });
    expect(result.results["a-q1"]).toBe("unanswered");
  });

  it("scores zero when nothing is answered", () => {
    expect(scoreQuiz(questions, {})).toMatchObject({ score: 0, percent: 0, unanswered: ["a-q1", "a-q2", "b-q1"] });
  });

  it("ignores answers to questions it was not given", () => {
    expect(scoreQuiz(questions, { "zz-q9": 0, "a-q1": 0 }).score).toBe(1);
  });

  it("does not read inherited keys as answers", () => {
    const one: ScorableQuestion[] = [{ id: "toString", correctIndex: 0 }];
    expect(scoreQuiz(one, {}).results["toString"]).toBe("unanswered");
  });

  it("refuses to score an empty quiz", () => {
    expect(() => scoreQuiz([], {})).toThrow(RangeError);
  });
});

describe("scoreByGroup", () => {
  it("counts right answers per group in first-seen order", () => {
    expect(scoreByGroup(questions, { "a-q1": 0, "a-q2": 1, "b-q1": 1 })).toEqual([
      { groupId: "a", score: 1, total: 2 },
      { groupId: "b", score: 1, total: 1 },
    ]);
  });

  it("leaves out questions with no group", () => {
    expect(scoreByGroup([{ id: "x", correctIndex: 0 }], { x: 0 })).toEqual([]);
  });
});
