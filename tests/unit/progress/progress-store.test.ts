import { describe, expect, it, vi } from "vitest";
import { createProgressStore } from "@/progress/progress-store";
import { PROGRESS_STORAGE_KEY } from "@/progress/progress-types";
import { EMPTY, MemoryStorage, namedError, TYPICAL } from "../../fixtures/progress-samples";

const NOW = new Date("2026-12-29T10:15:30.000Z");

function setup(storage: MemoryStorage | null = new MemoryStorage()) {
  const store = createProgressStore({ courseId: "test-course", courseVersion: "1.0.0", getStorage: () => storage, now: () => NOW });
  const saved = () => JSON.parse(storage?.items.get(PROGRESS_STORAGE_KEY) ?? "null") as unknown;
  return { store, storage, saved };
}

describe("progress store", () => {
  it("uses the versioned, namespaced key", () => {
    expect(PROGRESS_STORAGE_KEY).toBe("classhuman-outpost9:progress:v1");
  });

  it("starts empty, and stays empty when storage holds nothing", () => {
    const { store } = setup();
    expect(store.snapshot()).toEqual({ state: EMPTY, saveFailure: null, unreadable: false });
    store.load();
    expect(store.snapshot()).toEqual({ state: EMPTY, saveFailure: null, unreadable: false });
  });

  it("reads saved progress", () => {
    const { store, storage } = setup();
    storage?.items.set(PROGRESS_STORAGE_KEY, JSON.stringify(TYPICAL));
    store.load();
    expect(store.snapshot().state).toEqual(TYPICAL);
  });

  it("marks and unmarks lessons, keeps them sorted and saves each change", () => {
    const { store, saved } = setup();
    store.markLessonComplete("n-a");
    store.markLessonComplete("m-a");
    store.markLessonComplete("m-a");
    expect(store.snapshot().state.completedLessons).toEqual(["m-a", "n-a"]);
    expect(saved()).toEqual({ ...EMPTY, completedLessons: ["m-a", "n-a"] });
    store.unmarkLessonComplete("n-a");
    store.unmarkLessonComplete("never-marked");
    expect(saved()).toEqual({ ...EMPTY, completedLessons: ["m-a"] });
  });

  it("records the latest attempt and keeps the best percent", () => {
    const { store, saved } = setup();
    store.recordQuizResult({ quizId: "m-exam", score: 3, total: 3, answers: { "m-a-q1": 0 } });
    store.recordQuizResult({ quizId: "m-exam", score: 1, total: 3, answers: { "m-a-q1": 2 } });
    store.recordQuizResult({ quizId: "a-exam", score: 0, total: 2, answers: {} });
    expect(store.snapshot().state.quizResults).toEqual([
      { quizId: "a-exam", score: 0, total: 2, bestPercent: 0, answers: {}, completedAt: NOW.toISOString() },
      { quizId: "m-exam", score: 1, total: 3, bestPercent: 100, answers: { "m-a-q1": 2 }, completedAt: NOW.toISOString() },
    ]);
    expect(saved()).toEqual(store.snapshot().state);
    expect(() => store.recordQuizResult({ quizId: "m-exam", score: 0, total: 0, answers: {} })).toThrow(RangeError);
  });

  it("replaces the whole state and stamps the current course version", () => {
    const { store, saved } = setup();
    store.replace({ ...TYPICAL, courseVersion: "0.9.0", completedLessons: ["n-a", "m-a"] });
    expect(store.snapshot().state).toEqual(TYPICAL);
    expect(saved()).toEqual(TYPICAL);
  });

  it("resets to empty and removes the key", () => {
    const { store, storage } = setup();
    store.replace(TYPICAL);
    store.reset();
    expect(store.snapshot().state).toEqual(EMPTY);
    expect(storage?.items.has(PROGRESS_STORAGE_KEY)).toBe(false);
  });

  it("tells subscribers about each change until they unsubscribe", () => {
    const { store } = setup();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.markLessonComplete("m-a");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.reset();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["not JSON", "{oops"],
    ["the wrong shape", JSON.stringify({ ...TYPICAL, labs: [] })],
    ["another course", JSON.stringify({ ...TYPICAL, courseId: "other-course" })],
    ["a script in an ID", JSON.stringify({ ...TYPICAL, completedLessons: ["<img onerror=x>"] })],
  ])("treats stored %s as unreadable and starts empty", (_name, raw) => {
    const { store, storage } = setup();
    storage?.items.set(PROGRESS_STORAGE_KEY, raw);
    store.load();
    expect(store.snapshot()).toEqual({ state: EMPTY, saveFailure: null, unreadable: true });
    expect(storage?.items.get(PROGRESS_STORAGE_KEY)).toBe(raw);
    store.markLessonComplete("m-a");
    expect(store.snapshot().unreadable).toBe(false);
  });

  it.each([
    ["QuotaExceededError", "quota"],
    ["NS_ERROR_DOM_QUOTA_REACHED", "quota"],
    ["SecurityError", "disabled"],
    ["SomethingElse", "unknown"],
  ])("reports a failed save (%s) and keeps the state in memory", (name, reason) => {
    const { store, storage } = setup();
    if (storage) storage.failWith = namedError(name);
    store.markLessonComplete("m-a");
    expect(store.snapshot()).toEqual({ state: { ...EMPTY, completedLessons: ["m-a"] }, saveFailure: reason, unreadable: false });
    store.load();
    expect(store.snapshot().state.completedLessons).toEqual(["m-a"]);
    expect(store.snapshot().saveFailure).toBe(reason);
    store.reset();
    expect(store.snapshot()).toEqual({ state: EMPTY, saveFailure: reason, unreadable: false });
  });

  it("clears the failure once a save works again", () => {
    const { store, storage } = setup();
    if (storage) storage.failWith = namedError("QuotaExceededError");
    store.markLessonComplete("m-a");
    if (storage) storage.failWith = null;
    store.markLessonComplete("n-a");
    expect(store.snapshot().saveFailure).toBeNull();
  });

  it("reports storage that is missing or throws a non-error", () => {
    const missing = setup(null).store;
    missing.load();
    expect(missing.snapshot().saveFailure).toBe("disabled");
    const odd = createProgressStore({
      courseId: "test-course", courseVersion: "1.0.0",
      getStorage: () => {
        throw "blocked";
      },
    });
    odd.recordQuizResult({ quizId: "m-exam", score: 1, total: 2, answers: {} });
    expect(odd.snapshot().saveFailure).toBe("unknown");
    expect(odd.snapshot().state.quizResults[0]?.completedAt).toMatch(/^\d{4}-/);
  });
});
