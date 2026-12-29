// @vitest-environment jsdom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CopyButton } from "@/components/copy-button";
import { LessonCheck } from "@/components/lesson-check";
import { QuizForm } from "@/components/quiz-form";
import { SiteHeader } from "@/components/site-header";
import { TrainerNotesProvider } from "@/components/trainer-notes";
import type { QuestionView } from "@/quiz/question-view";
import { button, cleanup, click, render } from "../../helpers/render";

function question(id: string, lessonId: string, correctIndex: number, withCode = false): QuestionView {
  return {
    id, lessonId, correctIndex,
    promptHtml: `Prompt ${id}`,
    codeHtml: withCode ? "x = 1" : null,
    options: [0, 1, 2, 3].map((index) => ({ index, html: `Option ${index}` })),
    explanationHtml: `Because ${id}`,
  };
}
const QUESTIONS = [question("a-q1", "a", 0, true), question("a-q2", "a", 2), question("b-q1", "b", 1)];
const LESSONS = [{ id: "a", title: "Lesson A", href: "/modules/m/lessons/a/" }, { id: "b", title: "Lesson B", href: "/modules/m/lessons/b/" }];
const radio = (container: HTMLElement, id: string, index: number) => container.querySelector<HTMLInputElement>(`input[name="${id}"][value="${index}"]`);

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("LessonCheck", () => {
  it("reveals the answer and the reason on the first choice, then locks the question", () => {
    const container = render(<LessonCheck questions={QUESTIONS} />);
    expect(container.querySelector(".why")).toBeNull();
    expect(container.querySelector("pre code")?.textContent).toBe("x = 1");

    click(radio(container, "a-q1", 3));
    const card = container.querySelector("fieldset");
    expect(card?.querySelector(".is-wrong")?.textContent).toContain("Your answer: not correct");
    expect(card?.querySelector(".is-correct")?.textContent).toContain("Correct answer");
    expect(card?.querySelector(".why")?.textContent).toBe("Not correct. Because a-q1");
    expect(card?.querySelector(".why")?.getAttribute("role")).toBe("status");
    expect(radio(container, "a-q1", 0)?.disabled).toBe(true);
    expect(container.querySelectorAll(".why")).toHaveLength(1);
  });

  it("marks a right choice as correct", () => {
    const container = render(<LessonCheck questions={QUESTIONS} />);
    click(radio(container, "a-q2", 2));
    expect(container.querySelector(".is-correct")?.textContent).toContain("Your answer: correct");
    expect(container.querySelector(".is-wrong")).toBeNull();
    expect(container.querySelector(".why")?.textContent).toBe("Correct. Because a-q2");
  });
});

describe("QuizForm", () => {
  const form = () => render(<QuizForm questions={QUESTIONS} lessons={LESSONS} minutes={5} passPercent={70} />);

  it("starts with the clock, counts answers, lets an answer change and scores on finish", () => {
    vi.useFakeTimers();
    const container = form();
    expect(container.querySelector("fieldset")).toBeNull();
    click(button(container, "Start the clock"));
    expect(container.querySelector("[role=timer]")?.textContent).toBe("5:00 left, 0 of 3 answered");

    click(radio(container, "a-q1", 1));
    expect(container.querySelector(".is-picked")?.textContent).toContain("Option 1");
    click(radio(container, "a-q1", 0));
    click(radio(container, "b-q1", 3));
    act(() => vi.advanceTimersByTime(2000));
    expect(container.querySelector("[role=timer]")?.textContent).toBe("4:58 left, 2 of 3 answered");

    click(button(container, "Finish and score"));
    expect(container.querySelector(".big-score")?.textContent).toBe("33%");
    expect(container.querySelector("h2")?.textContent).toBe("Not yet. Start with the lowest row below.");
    expect(container.textContent).toContain("1 of 3 right. 1 left with no answer.");
    expect([...container.querySelectorAll("tbody tr")].map((row) => row.textContent)).toEqual(["Lesson A1 of 2", "Lesson B0 of 1"]);
    expect(container.querySelector("tbody a")?.getAttribute("href")).toContain("/modules/m/lessons/a");
    expect(container.querySelectorAll(".why")).toHaveLength(3);
    expect(container.querySelector(".why")?.getAttribute("role")).toBeNull();
    expect(document.activeElement).toBe(container.querySelector("h2"));
    expect(container.querySelector("[role=timer]")).toBeNull();
    expect(button(container, "Finish and score")).toBeUndefined();
  });

  it("scores the exam by itself when the clock reaches zero", () => {
    vi.useFakeTimers();
    const container = form();
    click(button(container, "Start the clock"));
    click(radio(container, "a-q1", 0));
    act(() => vi.advanceTimersByTime(5 * 60_000 + 1000));
    expect(container.querySelector(".notice")?.textContent).toBe("Time is up. Your answers so far were scored.");
    expect(container.querySelector(".big-score")?.textContent).toBe("33%");
  });

  it("runs with no clock when asked, and gives each verdict", () => {
    vi.useFakeTimers();
    const container = form();
    click(container.querySelector("input[type=checkbox]"));
    click(button(container, "Start"));
    expect(container.querySelector("[role=timer]")?.textContent).toBe("0 of 3 answered");
    act(() => vi.advanceTimersByTime(10 * 60_000));
    expect(container.querySelector(".big-score")).toBeNull();

    click(radio(container, "a-q1", 0));
    click(radio(container, "a-q2", 2));
    click(radio(container, "b-q1", 1));
    click(button(container, "Finish and score"));
    expect(container.querySelector(".big-score")?.textContent).toBe("100%");
    expect(container.querySelector("h2")?.textContent).toBe("Strong. Do it once more, then book the exam.");
    expect(container.querySelector(".notice")).toBeNull();

    click(button(container, "Try again"));
    click(button(container, "Start"));
    expect(container.querySelector("[role=timer]")?.textContent).toBe("0 of 3 answered");
  });

  it("calls a bare pass a pass with little room", () => {
    const container = render(<QuizForm questions={QUESTIONS} lessons={[]} minutes={5} passPercent={60} />);
    click(container.querySelector("input[type=checkbox]"));
    click(button(container, "Start"));
    click(radio(container, "a-q1", 0));
    click(radio(container, "a-q2", 2));
    click(button(container, "Finish and score"));
    expect(container.querySelector(".big-score")?.textContent).toBe("67%");
    expect(container.querySelector("h2")?.textContent).toBe("That's a pass, with little room to spare. Review the weak spots.");
    expect(container.querySelector("tbody th")?.textContent).toBe("a");
  });

  it("reshuffles questions and options at the start with the browser's random source", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const container = form();
    click(container.querySelector("input[type=checkbox]"));
    click(button(container, "Start"));
    expect([...container.querySelectorAll("fieldset")].map((card) => card.querySelector("input")?.name)).toEqual(["a-q2", "b-q1", "a-q1"]);
    expect([...(container.querySelector("fieldset")?.querySelectorAll("input") ?? [])].map((input) => input.value)).toEqual(["1", "2", "3", "0"]);
  });
});

describe("CopyButton", () => {
  it("copies the text and says so, then resets", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const container = render(<CopyButton text="print(1)" what="boot.py" />);
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("Copy: boot.py");
    await act(async () => container.querySelector("button")?.click());
    expect(writeText).toHaveBeenCalledWith("print(1)");
    expect(container.textContent).toBe("Copied");
    act(() => vi.advanceTimersByTime(1500));
    expect(container.textContent).toBe("Copy");
  });

  it("says so when the browser refuses the clipboard", async () => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) }, configurable: true });
    const container = render(<CopyButton text="x" what="sample" />);
    await act(async () => container.querySelector("button")?.click());
    expect(container.textContent).toBe("Select it");
  });
});

describe("TrainerNotesToggle", () => {
  it("switches the notes class and its pressed state", () => {
    const container = render(
      <TrainerNotesProvider>
        <SiteHeader />
      </TrainerNotesProvider>,
    );
    const toggle = button(container, "Trainer notes: off");
    expect(toggle?.getAttribute("aria-pressed")).toBe("false");
    click(toggle);
    expect(container.querySelector(".notes-on")).not.toBeNull();
    expect(button(container, "Trainer notes: on")?.getAttribute("aria-pressed")).toBe("true");
  });
});
