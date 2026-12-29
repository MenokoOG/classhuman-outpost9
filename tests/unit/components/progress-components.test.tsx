// @vitest-environment jsdom
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CourseProgress } from "@/components/course-progress";
import { ExamRunner } from "@/components/exam-runner";
import { LessonDoneButton } from "@/components/lesson-done-button";
import { ProgressProvider, useProgress } from "@/components/progress-provider";
import { ProgressSummary } from "@/components/progress-summary";
import { StorageBanner } from "@/components/storage-banner";
import { BestScore, LessonMark, TrackProgress } from "@/components/track-progress";
import { TRAINER_NOTES_KEY, TrainerNotesProvider, TrainerNotesToggle } from "@/components/trainer-notes";
import { PROGRESS_STORAGE_KEY } from "@/progress/progress-types";
import type { QuestionView } from "@/quiz/question-view";
import { COURSE, EMPTY, MemoryStorage, namedError, TYPICAL } from "../../fixtures/progress-samples";
import { makeStore, NOW, WithProgress } from "../../helpers/progress";
import { button, cleanup, click, render } from "../../helpers/render";

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function Count() {
  return <output>{useProgress().state.completedLessons.join(",")}</output>;
}

describe("ProgressProvider", () => {
  it("renders no progress on the server, then reads storage in the browser", () => {
    const storage = new MemoryStorage();
    storage.items.set(PROGRESS_STORAGE_KEY, JSON.stringify(TYPICAL));
    const tree = (
      <WithProgress store={makeStore(storage)}>
        <Count />
      </WithProgress>
    );
    expect(renderToStaticMarkup(tree)).toBe("<output></output>");
    const container = render(
      <WithProgress store={makeStore(storage)}>
        <Count />
      </WithProgress>,
    );
    expect(container.textContent).toBe("m-a,n-a");
  });

  it("makes its own store over localStorage and follows writes from another tab", () => {
    const container = render(
      <ProgressProvider course={COURSE} appVersion="0.1.0">
        <Count />
        <LessonDoneButton lessonId="m-b" />
      </ProgressProvider>,
    );
    click(button(container, "Mark lesson done"));
    expect(JSON.parse(window.localStorage.getItem(PROGRESS_STORAGE_KEY) ?? "{}")).toEqual({ ...EMPTY, completedLessons: ["m-b"] });

    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(TYPICAL));
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "some-other-key" })));
    expect(container.querySelector("output")?.textContent).toBe("m-b");
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: PROGRESS_STORAGE_KEY })));
    expect(container.querySelector("output")?.textContent).toBe("m-a,n-a");
    window.localStorage.clear();
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: null })));
    expect(container.querySelector("output")?.textContent).toBe("");
  });

  it("refuses a progress component with no provider", () => {
    expect(() => renderToStaticMarkup(<Count />)).toThrow(/ProgressProvider/);
  });
});

describe("StorageBanner", () => {
  const banner = (storage: MemoryStorage | null) => {
    const store = makeStore(storage);
    const container = render(
      <WithProgress store={store}>
        <StorageBanner />
      </WithProgress>,
    );
    return { store, status: container.querySelector("[role=status]") };
  };

  it("is an empty live region while everything is saved", () => {
    const { status, store } = banner(new MemoryStorage());
    act(() => store.markLessonComplete("m-a"));
    expect(status?.textContent).toBe("");
  });

  it.each([
    ["QuotaExceededError", "This browser's storage is full, so your progress cannot be saved here."],
    ["SecurityError", "Storage is turned off in this browser, so your progress cannot be saved here."],
    ["Other", "Your progress could not be saved in this browser."],
  ])("says why a save failed (%s) and points to the progress file", (name, words) => {
    const storage = new MemoryStorage();
    const { status, store } = banner(storage);
    storage.failWith = namedError(name);
    act(() => store.markLessonComplete("m-a"));
    expect(status?.textContent).toBe(`${words} It lasts until you close this tab. Download a progress file to keep it.`);
    expect(status?.querySelector("a")?.getAttribute("href")).toContain("/progress");
  });

  it("says so at once when storage is missing", () => {
    expect(banner(null).status?.textContent).toContain("Storage is turned off");
  });

  it("says saved data could not be read", () => {
    const storage = new MemoryStorage();
    storage.items.set(PROGRESS_STORAGE_KEY, "{oops");
    expect(banner(storage).status?.textContent).toBe("The progress saved in this browser could not be read, so the course started fresh. Your next change replaces it.");
  });

  it("keeps and reports saved items the course no longer has (plan edge case 15)", () => {
    const storage = new MemoryStorage();
    storage.items.set(PROGRESS_STORAGE_KEY, JSON.stringify({ ...TYPICAL, completedLessons: ["m-a", "old-1", "old-2"] }));
    const { status, store } = banner(storage);
    expect(status?.textContent).toContain("Your saved progress names 2 items this course no longer has. Nothing was removed");
    expect(store.snapshot().state.completedLessons).toEqual(["m-a", "old-1", "old-2"]);
    act(() => store.unmarkLessonComplete("old-2"));
    expect(status?.textContent).toContain("names 1 item this course");
  });
});

describe("lesson and track marks", () => {
  it("marks a lesson done and undoes it", () => {
    const store = makeStore();
    const container = render(
      <WithProgress store={store}>
        <LessonDoneButton lessonId="m-a" />
      </WithProgress>,
    );
    click(button(container, "Mark lesson done"));
    expect(store.snapshot().state.completedLessons).toEqual(["m-a"]);
    click(button(container, "Done ✓ (undo)"));
    expect(store.snapshot().state.completedLessons).toEqual([]);
    expect(button(container, "Mark lesson done")).toBeDefined();
  });

  it("counts lessons done and points at the first one not done", () => {
    const store = makeStore();
    const container = render(
      <WithProgress store={store}>
        <CourseProgress />
      </WithProgress>,
    );
    expect(container.querySelector("p")?.textContent).toBe("0 of 3 lessons done");
    expect(container.querySelector("a")?.textContent).toBe("Start: Lesson A");
    act(() => store.markLessonComplete("m-a"));
    expect(container.querySelector("p")?.textContent).toBe("1 of 3 lessons done");
    expect(container.querySelector("a")?.textContent).toContain("Continue: Lesson");
    expect(container.querySelector("a")?.getAttribute("href")).toContain("/modules/m/lessons/m-b");
    act(() => {
      store.markLessonComplete("m-b");
      store.markLessonComplete("n-a");
      store.markLessonComplete("not-in-course");
    });
    expect(container.querySelector("p")?.textContent).toBe("3 of 3 lessons done");
    expect(container.querySelector("a")?.textContent).toBe("Continue: Lesson A");
  });

  it("shows a track bar, a check mark for a done lesson and the best exam score", () => {
    const store = makeStore();
    const container = render(
      <WithProgress store={store}>
        <TrackProgress moduleId="m" moduleTitle="Module M" />
        <TrackProgress moduleId="gone" moduleTitle="Gone" />
        <a href="#x">
          <LessonMark lessonId="m-a" number={1} />
          Lesson A
        </a>
        <em>
          Practice exam
          <BestScore moduleId="m" />
        </em>
      </WithProgress>,
    );
    const bar = container.querySelector("progress");
    expect(bar?.getAttribute("aria-label")).toBe("Module M: 0 of 2 lessons done");
    expect([bar?.max, bar?.value]).toEqual([2, 0]);
    expect(container.querySelectorAll("progress")[1]?.getAttribute("aria-label")).toBe("Gone: 0 of 0 lessons done");
    expect(container.querySelector("a")?.textContent).toBe("1Lesson A");
    expect(container.querySelector("em")?.textContent).toBe("Practice exam");

    act(() => {
      store.markLessonComplete("m-a");
      store.recordQuizResult({ quizId: "m-exam", score: 2, total: 3, answers: {} });
    });
    expect(bar?.getAttribute("aria-label")).toBe("Module M: 1 of 2 lessons done");
    expect(bar?.value).toBe(1);
    expect(container.querySelector("a")?.textContent).toBe("✓Done: Lesson A");
    expect(container.querySelector(".num.is-done [aria-hidden=true]")?.textContent).toBe("✓");
    expect(container.querySelector("em")?.textContent).toBe("Practice exam: best 67%");
  });
});

describe("ExamRunner", () => {
  const question = (id: string, lessonId: string, correctIndex: number): QuestionView => ({
    id, lessonId, correctIndex, promptHtml: id, codeHtml: null,
    options: [0, 1, 2, 3].map((index) => ({ index, html: `Option ${index}` })), explanationHtml: "why",
  });
  const QUESTIONS = [question("m-a-q1", "m-a", 0), question("m-a-q2", "m-a", 2), question("m-b-q1", "m-b", 1)];
  const radio = (container: HTMLElement, id: string, index: number) => container.querySelector<HTMLInputElement>(`input[name="${id}"][value="${index}"]`);
  const exam = (store = makeStore()) => ({
    store,
    container: render(
      <WithProgress store={store}>
        <ExamRunner quizId="m-exam" questions={QUESTIONS} lessons={[]} minutes={5} passPercent={70} />
      </WithProgress>,
    ),
  });

  it("records each scored attempt with its answers and shows the best so far", () => {
    const { store, container } = exam();
    expect(container.querySelector(".best-so-far")).toBeNull();
    click(container.querySelector("input[type=checkbox]"));
    click(button(container, "Start"));
    click(radio(container, "m-a-q1", 3));
    click(radio(container, "m-a-q1", 0));
    click(radio(container, "m-b-q1", 1));
    expect(store.snapshot().state.quizResults).toEqual([]);
    click(button(container, "Finish and score"));
    expect(store.snapshot().state.quizResults).toEqual([
      { quizId: "m-exam", score: 2, total: 3, bestPercent: 67, answers: { "m-a-q1": 0, "m-b-q1": 1 }, completedAt: NOW.toISOString() },
    ]);
    expect(container.querySelector(".best-so-far")?.textContent).toBe("Best so far: 67%");

    click(button(container, "Try again"));
    click(button(container, "Start"));
    click(button(container, "Finish and score"));
    expect(store.snapshot().state.quizResults[0]).toMatchObject({ score: 0, bestPercent: 67, answers: {} });
    expect(container.querySelector(".best-so-far")?.textContent).toBe("Best so far: 67%");
  });

  it("records once when the clock ends the exam", () => {
    vi.useFakeTimers();
    const store = makeStore();
    const record = vi.spyOn(store, "recordQuizResult");
    const { container } = exam(store);
    click(button(container, "Start the clock"));
    click(radio(container, "m-a-q2", 2));
    act(() => vi.advanceTimersByTime(5 * 60_000 + 3000));
    expect(record).toHaveBeenCalledTimes(1);
    expect(store.snapshot().state.quizResults[0]).toMatchObject({ score: 1, total: 3, bestPercent: 33, answers: { "m-a-q2": 2 } });
  });
});

describe("ProgressSummary", () => {
  it("shows the lesson count, and says so when no exam was taken", () => {
    const container = render(
      <WithProgress>
        <ProgressSummary />
      </WithProgress>,
    );
    expect(container.textContent).toBe("0 of 3 lessons doneNo practice exam taken yet.");
  });

  it("lists each exam's latest and best result", () => {
    const store = makeStore();
    store.replace(TYPICAL);
    const container = render(
      <WithProgress store={store}>
        <ProgressSummary />
      </WithProgress>,
    );
    expect(container.querySelector(".lead")?.textContent).toBe("2 of 3 lessons done");
    expect([...container.querySelectorAll("tbody tr")].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ["Module M", "2 of 3", "100%", "2026-12-29"],
    ]);
  });
});

describe("trainer notes preference", () => {
  const notes = () =>
    render(
      <TrainerNotesProvider>
        <TrainerNotesToggle />
      </TrainerNotesProvider>,
    );

  it("remembers the switch in this browser, outside the progress key", () => {
    const container = notes();
    click(button(container, "Trainer notes: off"));
    expect(window.localStorage.getItem(TRAINER_NOTES_KEY)).toBe("on");
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull();
    cleanup();
    expect(button(notes(), "Trainer notes: on")?.getAttribute("aria-pressed")).toBe("true");
  });

  it("follows a change made in another tab", () => {
    const container = notes();
    window.localStorage.setItem(TRAINER_NOTES_KEY, "on");
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: PROGRESS_STORAGE_KEY })));
    expect(button(container, "Trainer notes: off")).toBeDefined();
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: TRAINER_NOTES_KEY })));
    expect(button(container, "Trainer notes: on")).toBeDefined();
    window.localStorage.clear();
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: null })));
    expect(button(container, "Trainer notes: off")).toBeDefined();
  });
});
