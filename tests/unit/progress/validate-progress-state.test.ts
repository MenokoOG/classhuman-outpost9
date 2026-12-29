import { describe, expect, it } from "vitest";
import { emptyProgress, isEmptyProgress } from "@/progress/progress-types";
import { isIsoTimestamp, validateProgressState } from "@/progress/validate-progress-state";
import { EMPTY, TYPICAL } from "../../fixtures/progress-samples";

const result = TYPICAL.quizResults[0];
const withResult = (change: object) => ({ ...TYPICAL, quizResults: [{ ...result, ...change }] });
const problem = (value: unknown): string => {
  const checked = validateProgressState(value);
  return checked.ok ? "ok" : checked.problem;
};

describe("validateProgressState", () => {
  it("accepts an empty and a typical state", () => {
    expect(validateProgressState(EMPTY)).toEqual({ ok: true, state: EMPTY });
    expect(validateProgressState(JSON.parse(JSON.stringify(TYPICAL)))).toEqual({ ok: true, state: TYPICAL });
  });

  it("returns the arrays in the fixed order", () => {
    const second = { ...result, quizId: "a-exam" };
    const checked = validateProgressState({ ...TYPICAL, completedLessons: ["n-a", "m-a"], quizResults: [result, second] });
    expect(checked.ok && checked.state.completedLessons).toEqual(["m-a", "n-a"]);
    expect(checked.ok && checked.state.quizResults.map((entry) => entry.quizId)).toEqual(["a-exam", "m-exam"]);
  });

  it.each([
    ["null", null],
    ["a string", "progress"],
    ["an array", []],
    ["a class instance", new Date()],
    ["a missing key", { formatVersion: 1, courseId: "c", courseVersion: "1.0.0", completedLessons: [] }],
    ["an extra key", { ...EMPTY, labs: [] }],
  ])("rejects %s", (_name, value) => {
    expect(problem(value)).toContain("exactly the keys");
  });

  it.each([
    [{ ...EMPTY, formatVersion: 2 }, "formatVersion must be 1"],
    [{ ...EMPTY, courseId: "Bad ID" }, "courseId"],
    [{ ...EMPTY, courseVersion: "1.0" }, "courseVersion"],
    [{ ...EMPTY, courseVersion: 1 }, "courseVersion"],
    [{ ...EMPTY, completedLessons: "m-a" }, "completedLessons"],
    [{ ...EMPTY, completedLessons: ["m-a", 7] }, "completedLessons"],
    [{ ...EMPTY, completedLessons: ["<script>"] }, "completedLessons"],
    [{ ...EMPTY, completedLessons: ["m-a", "m-a"] }, "lists m-a twice"],
    [{ ...EMPTY, quizResults: {} }, "quizResults must be a list"],
    [{ ...EMPTY, quizResults: [null] }, "quizResults[0] must have exactly the keys"],
    [withResult({ extra: 1 }), "exactly the keys"],
    [withResult({ quizId: "M exam" }), "quizId"],
    [withResult({ total: 0 }), "total"],
    [withResult({ total: 1.5 }), "total"],
    [withResult({ score: 4 }), "score"],
    [withResult({ score: -1 }), "score"],
    [withResult({ score: "2" }), "score"],
    [withResult({ bestPercent: 101 }), "bestPercent"],
    [withResult({ completedAt: "yesterday" }), "completedAt"],
    [withResult({ completedAt: "2026-13-45T10:15:30.000Z" }), "completedAt"],
    [withResult({ answers: [] }), "answers must be an object"],
    [withResult({ answers: { "m-a-q1": 0, "m-a-q2": 1, "m-b-q1": 2, "m-b-q2": 0 } }), "more entries than total"],
    [withResult({ answers: { "m-a-q1": "0" } }), "answers.m-a-q1"],
    [withResult({ answers: { "Bad key": 0 } }), "answers.Bad key"],
    [{ ...TYPICAL, quizResults: [result, result] }, "lists m-exam twice"],
  ])("rejects %j", (value, expected) => {
    expect(problem(value)).toContain(expected);
  });

  it("copies the answers, so the result does not share them with the input", () => {
    const input = JSON.parse(JSON.stringify(TYPICAL)) as typeof TYPICAL;
    const checked = validateProgressState(input);
    expect(checked.ok && checked.state.quizResults[0]?.answers).not.toBe(input.quizResults[0]?.answers);
  });
});

describe("progress type helpers", () => {
  it("knows an empty state", () => {
    expect(isEmptyProgress(emptyProgress("c", "1.0.0"))).toBe(true);
    expect(isEmptyProgress(TYPICAL)).toBe(false);
    expect(isEmptyProgress({ ...EMPTY, completedLessons: ["m-a"] })).toBe(false);
  });

  it("accepts only the timestamp form the app writes", () => {
    expect(isIsoTimestamp(new Date(0).toISOString())).toBe(true);
    expect(isIsoTimestamp("2026-12-29T10:15:30Z")).toBe(false);
    expect(isIsoTimestamp(0)).toBe(false);
  });
});
