import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { ContentError, NotFoundError } from "@/content/content-errors";
import { getLesson, getModule, getQuiz, loadCourse } from "@/content/load-course";
import { COURSE, LESSON, MODULE, QUIZ } from "../fixtures/content-samples";

describe("loadCourse on the real content/ folder", () => {
  const course = loadCourse();

  it("loads the course header", () => {
    expect(course).toMatchObject({ id: "outpost9-python", version: "1.0.1", title: "Outpost 9 Python course" });
  });

  it("loads the modules in order, each with lessons and one quiz per lesson", () => {
    expect(course.modules.map((courseModule) => courseModule.id)).toEqual(["pcep", "pcap", "pcat", "pcea", "pcad", "pcei", "pcpp1", "pcpp2", "cap"]);
    for (const courseModule of course.modules) {
      expect(courseModule.lessons.map((lesson) => lesson.order)).toEqual(courseModule.lessons.map((_, index) => index + 1));
      expect(courseModule.quizzes.map((quiz) => quiz.lessonId)).toEqual(courseModule.lessons.map((lesson) => lesson.id));
    }
  });

  it("gives only the last module no exam", () => {
    expect(course.modules.filter((courseModule) => courseModule.exam === null).map((courseModule) => courseModule.id)).toEqual(["cap"]);
  });

  it("resolves every route ID and returns the same object the course holds", () => {
    for (const courseModule of course.modules) {
      expect(getModule(courseModule.id)).toBe(courseModule);
      for (const lesson of courseModule.lessons) expect(getLesson(courseModule.id, lesson.id)).toBe(lesson);
      for (const quiz of courseModule.quizzes) expect(getQuiz(courseModule.id, quiz.id)).toBe(quiz);
    }
  });

  it("throws NotFoundError for unknown IDs", () => {
    expect(() => getModule("nope")).toThrow(NotFoundError);
    expect(() => getLesson("pcep", "pcap-1")).toThrow(NotFoundError);
    expect(() => getQuiz("pcep", "nope")).toThrow(NotFoundError);
    expect(() => getLesson("nope", "pcep-1")).toThrow(/No module with id "nope"/);
  });
});

describe("loadCourse failure behavior", () => {
  const root = mkdtempSync(join(tmpdir(), "outpost9-content-"));
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  /** Write a small valid course, then let the test damage it. */
  function makeCourse(name: string): { content: string; pub: string } {
    const content = join(root, name, "content");
    const pub = join(root, name, "public");
    mkdirSync(join(content, "modules/01-m/lessons"), { recursive: true });
    mkdirSync(join(content, "modules/01-m/quizzes"), { recursive: true });
    mkdirSync(join(pub, "content"), { recursive: true });
    writeFileSync(join(content, "course.md"), COURSE);
    writeFileSync(join(content, "modules/01-m/module.md"), MODULE);
    writeFileSync(join(content, "modules/01-m/lessons/m-1.md"), LESSON);
    writeFileSync(join(content, "modules/01-m/quizzes/m-1.md"), QUIZ);
    writeFileSync(join(pub, "content/m-1-chart.png"), "png");
    return { content, pub };
  }

  it("loads a small valid course from another folder", () => {
    const { content, pub } = makeCourse("valid");
    expect(loadCourse(content, pub).modules[0]?.lessons[0]?.id).toBe("m-1");
  });

  it("names the file when a content file is missing", () => {
    const { content, pub } = makeCourse("no-module-file");
    rmSync(join(content, "modules/01-m/module.md"));
    expect(() => loadCourse(content, pub)).toThrow(/modules\/01-m\/module\.md: file: cannot be read/);
  });

  it("fails when a folder is missing", () => {
    const { content, pub } = makeCourse("no-quizzes");
    rmSync(join(content, "modules/01-m/quizzes"), { recursive: true });
    expect(() => loadCourse(content, pub)).toThrow(ContentError);
    expect(() => loadCourse(join(root, "nowhere"), pub)).toThrow(ContentError);
  });

  it("fails when a mission image has no file", () => {
    const { content, pub } = makeCourse("no-image");
    rmSync(join(pub, "content/m-1-chart.png"));
    expect(() => loadCourse(content, pub)).toThrow(/lesson m-1: image: no file at public\/content\/m-1-chart\.png/);
  });

  it("fails the validator on a broken link between files", () => {
    const { content, pub } = makeCourse("broken-link");
    cpSync(join(content, "modules/01-m/quizzes/m-1.md"), join(content, "modules/01-m/quizzes/m-2.md"));
    expect(() => loadCourse(content, pub)).toThrow(/duplicate id "m-1-check"/);
  });
});
