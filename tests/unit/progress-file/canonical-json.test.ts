import { describe, expect, it } from "vitest";
import { canonicalJson, canonicalProgressJson } from "@/progress-file/canonical-json";
import { TYPICAL } from "../../fixtures/progress-samples";

describe("canonicalJson", () => {
  it("sorts object keys at every depth and adds no whitespace", () => {
    expect(canonicalJson({ b: 1, a: { d: [true, null], c: "x" } })).toBe('{"a":{"c":"x","d":[true,null]},"b":1}');
  });

  it("gives the same text whatever order the keys were added in", () => {
    expect(canonicalJson({ one: 1, two: 2, three: 3 })).toBe(canonicalJson({ three: 3, two: 2, one: 1 }));
  });

  it("keeps array order", () => {
    expect(canonicalJson([3, 1, 2])).toBe("[3,1,2]");
  });

  it("escapes strings as JSON does", () => {
    expect(canonicalJson('a"b\n')).toBe('"a\\"b\\n"');
  });

  it("refuses a number JSON cannot carry", () => {
    expect(() => canonicalJson({ score: Number.NaN })).toThrow(RangeError);
    expect(() => canonicalJson([Number.POSITIVE_INFINITY])).toThrow(RangeError);
  });
});

describe("canonicalProgressJson", () => {
  it("is stable for the typical state", () => {
    expect(canonicalProgressJson(TYPICAL)).toBe(
      '{"completedLessons":["m-a","n-a"],"courseId":"test-course","courseVersion":"1.0.0","formatVersion":1,' +
        '"quizResults":[{"answers":{"m-a-q1":0,"m-a-q2":3,"m-b-q1":2},"bestPercent":100,"completedAt":"2026-12-29T10:15:30.000Z","quizId":"m-exam","score":2,"total":3}]}',
    );
  });

  it("does not depend on array or answer order", () => {
    const result = TYPICAL.quizResults[0];
    if (!result) throw new Error("fixture has no result");
    const shuffled = {
      ...TYPICAL,
      completedLessons: ["n-a", "m-a"],
      quizResults: [{ ...result, quizId: "z-exam" }, { ...result, answers: { "m-b-q1": 2, "m-a-q2": 3, "m-a-q1": 0 } }],
    };
    const ordered = { ...TYPICAL, quizResults: [result, { ...result, quizId: "z-exam" }] };
    expect(canonicalProgressJson(shuffled)).toBe(canonicalProgressJson(ordered));
  });
});
