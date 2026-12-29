import { describe, expect, it } from "vitest";
import { ContentError } from "@/content/content-errors";
import { parseCourse } from "@/content/parse-course";
import { parseLesson } from "@/content/parse-lesson";
import { parseModule } from "@/content/parse-module";
import { parseQuiz } from "@/content/parse-quiz";
import { COURSE, LESSON, MODULE, QUIZ, swapLine } from "../../fixtures/content-samples";

describe("parseLesson", () => {
  const lesson = parseLesson(LESSON, "l.md", "m");

  it("reads the header and the text sections", () => {
    expect(lesson).toMatchObject({ id: "m-1", moduleId: "m", title: "First lesson", order: 1, section: "Basics", weight: "17%" });
    expect(lesson.idea).toBe("Idea one.\n\nIdea two with `code`.");
    expect(lesson.trainerNotes).toBe("Ask the group.");
    expect(lesson.tips).toEqual(["Tip one", "Tip two"]);
    expect(lesson.troubleshooting).toEqual(["`NameError`: a typo."]);
  });

  it("reads points with objectives, text, code and attached output", () => {
    expect(lesson.points).toEqual([
      {
        title: "A point",
        objectives: ["1.1.1", "1.1.2"],
        blocks: [
          { kind: "text", markdown: "Some text." },
          { kind: "code", language: "python", code: "print(1)", output: "1" },
          { kind: "text", markdown: "More text." },
        ],
      },
      { title: "Another point", objectives: [], blocks: [{ kind: "code", language: "console", code: "ls" }] },
    ]);
  });

  it("reads mission files, runs and images", () => {
    expect(lesson.mission).toEqual([
      { kind: "file", file: "boot.py", isNew: true, language: "python", code: "print('hi')" },
      { kind: "file", file: "data/a.csv", isNew: false, language: "text", code: "a,b" },
      { kind: "run", command: "python boot.py", stdin: "Ada", output: "hi" },
      { kind: "run", command: "python -m x", output: "ok" },
      { kind: "image", alt: "Chart made by this mission", src: "/content/m-1-chart.png" },
    ]);
  });

  it.each([
    ["the wrong kind", swapLine(LESSON, "kind: lesson", "kind: quiz")],
    ["a missing section", swapLine(LESSON, "## Trainer notes", null)],
    ["a section out of order", swapLine(swapLine(LESSON, "## Pro tips", "## X"), "## When it breaks", "## Pro tips")],
    ["an order of zero", swapLine(LESSON, "order: 1", "order: 0")],
    ["text before the first point", swapLine(LESSON, "### A point", "Stray text.")],
    ["no points at all", swapLine(swapLine(LESSON, "### A point", "### "), "### Another point", "### ")],
    ["an output fence with no code before it", swapLine(LESSON, "```console", "```output")],
    ["an unknown code language", swapLine(LESSON, "```console", "```ruby")],
    ["objectives after content", swapLine(LESSON, "More text.", "Objectives: 9.9")],
    ["a list inside a point", swapLine(LESSON, "More text.", "- item")],
    ["a file step with neither new nor replace", swapLine(LESSON, '```python file="boot.py" new', '```python file="boot.py"')],
    ["a file step with an unknown language", swapLine(LESSON, '```python file="boot.py" new', '```ruby file="boot.py" new')],
    ["a run step with no output", swapLine(LESSON, "ok", "ok").replace("```console run\npython -m x\n```\n\n```output\nok\n```\n", "```console run\npython -m x\n```\n")],
    ["a mission fence that is neither file nor run", swapLine(LESSON, "```console run", "```console")],
    ["text inside the mission", swapLine(LESSON, "![Chart made by this mission](/content/m-1-chart.png)", "Loose text.")],
    ["a tips section that is not a list", swapLine(swapLine(LESSON, "- Tip one", "Tip one"), "- Tip two", "Tip two")],
    ["an idea that is not text", swapLine(swapLine(LESSON, "Idea one.", "- Idea"), "Idea two with `code`.", "- more")],
  ])("rejects %s", (_name, text) => {
    expect(() => parseLesson(text, "l.md", "m")).toThrow(ContentError);
  });
});

describe("parseQuiz", () => {
  it("reads questions, options, the correct index and the explanation", () => {
    expect(parseQuiz(QUIZ, "q.md", "m")).toEqual({
      id: "m-1-check",
      moduleId: "m",
      lessonId: "m-1",
      questions: [
        { id: "m-1-q1", prompt: "What does this print?", code: "print(1)", options: ["1", "2", "[1]", "None"], correctIndex: 0, explanation: "It prints `1`." },
        { id: "m-1-q2", prompt: "Pick one.", options: ["no", "yes"], correctIndex: 1, explanation: "Because." },
      ],
    });
  });

  it.each([
    ["the wrong kind", swapLine(QUIZ, "kind: quiz", "kind: lesson")],
    ["content before the first question", swapLine(QUIZ, "## m-1-q1", "Loose text.")],
    ["a question with no prompt", swapLine(QUIZ, "What does this print?", null)],
    ["code that is not python", swapLine(QUIZ, "```python", "```console")],
    ["no options", swapLine(swapLine(QUIZ, "- [ ] no", null), "- [x] yes", null)],
    ["two correct options", swapLine(QUIZ, "- [ ] no", "- [x] no")],
    ["no correct option", swapLine(QUIZ, "- [x] yes", "- [ ] yes")],
    ["an option with no checkbox", swapLine(QUIZ, "- [ ] no", "- no")],
    ["a missing Why line", swapLine(QUIZ, "Why: Because.", null)],
    ["content after the Why line", swapLine(QUIZ, "Why: Because.", "Why: Because.\n\nExtra text.")],
  ])("rejects %s", (_name, text) => {
    expect(() => parseQuiz(text, "q.md", "m")).toThrow(ContentError);
  });
});

describe("parseModule", () => {
  it("reads a module with an exam", () => {
    expect(parseModule(MODULE, "m.md")).toEqual({
      id: "m", title: "Landing", subtitle: "Python basics", order: 1, blurb: "A blurb.",
      exam: { code: "X-1", questionCount: 35, minutes: 50, passPercent: 70 },
    });
  });

  it("reads an exam with no time limit and a module with no exam", () => {
    expect(parseModule(swapLine(MODULE, "examMinutes: 50", null), "m.md").exam?.minutes).toBeNull();
    const noExam = ["examCode: X-1", "examQuestions: 35", "examMinutes: 50", "examPassPercent: 70"].reduce((text, line) => swapLine(text, line, null), MODULE);
    expect(parseModule(noExam, "m.md").exam).toBeNull();
  });

  it.each([
    ["the wrong kind", swapLine(MODULE, "kind: module", "kind: lesson")],
    ["an exam with no pass mark", swapLine(MODULE, "examPassPercent: 70", null)],
    ["a pass mark over 100", swapLine(MODULE, "examPassPercent: 70", "examPassPercent: 170")],
    ["minutes with no exam", ["examCode: X-1", "examQuestions: 35", "examPassPercent: 70"].reduce((text, line) => swapLine(text, line, null), MODULE)],
    ["a missing blurb", swapLine(MODULE, "A blurb.", null)],
  ])("rejects %s", (_name, text) => {
    expect(() => parseModule(text, "m.md")).toThrow(ContentError);
  });
});

describe("parseCourse", () => {
  it("reads the header and the home page text", () => {
    expect(parseCourse(COURSE, "course.md")).toEqual({
      id: "course", version: "1.0.0", title: "A course", pitch: "Learn it.", howItWorks: ["Read.", "Do."],
      setup: [
        { kind: "text", markdown: "Install it:" },
        { kind: "code", language: "console", label: "bash", code: "mkdir x" },
        { kind: "text", markdown: "Run from `x`." },
      ],
      aboutExams: "Checked.\n\nOriginal.",
    });
  });

  it.each([
    ["the wrong kind", swapLine(COURSE, "kind: course", "kind: module")],
    ["a version that is not semver", swapLine(COURSE, "version: 1.0.0", "version: v1")],
    ["a missing section", swapLine(COURSE, "## About the exams", null)],
  ])("rejects %s", (_name, text) => {
    expect(() => parseCourse(text, "course.md")).toThrow(ContentError);
  });
});
