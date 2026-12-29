import { describe, expect, it } from "vitest";
import { formatClock, practiceExamMinutes } from "@/quiz/exam-time";
import { seededRandom, shuffle } from "@/quiz/shuffle";

describe("practiceExamMinutes", () => {
  it("keeps the real exam's pace", () => {
    expect(practiceExamMinutes({ questionCount: 35, minutes: 50 }, 31)).toBe(44);
    expect(practiceExamMinutes({ questionCount: 50, minutes: 90 }, 50)).toBe(90);
  });

  it("uses 1.5 minutes a question when the exam gives no limit", () => {
    expect(practiceExamMinutes({ questionCount: 46, minutes: null }, 38)).toBe(57);
  });

  it("never goes under 5 minutes", () => {
    expect(practiceExamMinutes({ questionCount: 40, minutes: 40 }, 1)).toBe(5);
  });

  it.each([[0], [-3], [2.5]])("rejects a pool of %d questions", (size) => {
    expect(() => practiceExamMinutes({ questionCount: 35, minutes: 50 }, size)).toThrow(RangeError);
  });

  it("rejects an exam with no questions", () => {
    expect(() => practiceExamMinutes({ questionCount: 0, minutes: 50 }, 10)).toThrow(RangeError);
  });
});

describe("formatClock", () => {
  it.each([[0, "0:00"], [9, "0:09"], [60, "1:00"], [2645, "44:05"], [-5, "0:00"], [59.9, "0:59"]])("formats %d as %s", (seconds, text) => {
    expect(formatClock(seconds)).toBe(text);
  });
});

describe("shuffle", () => {
  it("keeps every item and leaves the input alone", () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input, seededRandom("seed"));
    expect([...result].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });

  it("gives the same order for the same seed and a different order for another", () => {
    const items = Array.from({ length: 20 }, (_, index) => index);
    expect(shuffle(items, seededRandom("pcep-1-q1"))).toEqual(shuffle(items, seededRandom("pcep-1-q1")));
    expect(shuffle(items, seededRandom("pcep-1-q1"))).not.toEqual(shuffle(items, seededRandom("pcep-1-q2")));
  });

  it("follows the injected random source", () => {
    expect(shuffle(["a", "b", "c"], () => 0)).toEqual(["b", "c", "a"]);
    expect(shuffle(["a", "b", "c"], () => 0.999)).toEqual(["a", "b", "c"]);
  });

  it("handles empty and single-item lists", () => {
    expect(shuffle([], Math.random)).toEqual([]);
    expect(shuffle(["only"], Math.random)).toEqual(["only"]);
  });

  it("produces numbers in [0, 1)", () => {
    const random = seededRandom("range");
    for (let index = 0; index < 1000; index += 1) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
