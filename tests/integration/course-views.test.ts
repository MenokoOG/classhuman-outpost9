import { describe, expect, it } from "vitest";
import { lessonNeighbors } from "@/content/lesson-neighbors";
import { getLesson, getQuiz, loadCourse } from "@/content/load-course";
import { toQuestionViews } from "@/content/quiz-view";
import { examPath, homePath, lessonPath, modulePath } from "@/lib/routes";

const course = loadCourse();

describe("lessonNeighbors", () => {
  it("has no previous lesson at the start of the course", () => {
    const { previous, next } = lessonNeighbors(course, getLesson("pcep", "pcep-1"));
    expect(previous).toBeNull();
    expect(next).toEqual({ kind: "lesson", moduleId: "pcep", lessonId: "pcep-2", title: "Cycle the airlock" });
  });

  it("leads from a module's last lesson to its practice exam", () => {
    expect(lessonNeighbors(course, getLesson("pcep", "pcep-5")).next).toEqual({ kind: "exam", moduleId: "pcep", title: "Practice exam" });
  });

  it("goes back across a module boundary", () => {
    expect(lessonNeighbors(course, getLesson("pcap", "pcap-1")).previous).toMatchObject({ kind: "lesson", moduleId: "pcep", lessonId: "pcep-5" });
  });

  it("ends the course at the last lesson of the module with no exam", () => {
    expect(lessonNeighbors(course, getLesson("cap", "cap-1")).next).toMatchObject({ kind: "lesson", lessonId: "cap-2" });
    expect(lessonNeighbors(course, getLesson("cap", "cap-2")).next).toBeNull();
  });
});

describe("toQuestionViews", () => {
  const quiz = getQuiz("pcep", "pcep-1-check");
  const views = toQuestionViews(quiz);

  it("renders each question and keeps every option exactly once", () => {
    expect(views).toHaveLength(quiz.questions.length);
    views.forEach((view, position) => {
      const question = quiz.questions[position];
      expect(view.id).toBe(question?.id);
      expect(view.lessonId).toBe("pcep-1");
      expect(view.correctIndex).toBe(question?.correctIndex);
      expect(view.options.map((option) => option.index).sort()).toEqual(question?.options.map((_, index) => index));
    });
  });

  it("renders code and inline code as HTML", () => {
    expect(views[0]?.codeHtml).toContain("hljs-");
    expect(views[0]?.explanationHtml).toContain("<code>7 // 2</code>");
  });

  it("orders options the same way on every build, and not always correct-first", () => {
    expect(toQuestionViews(quiz)).toEqual(views);
    const allViews = course.modules.flatMap((courseModule) => courseModule.quizzes).flatMap(toQuestionViews);
    const correctFirst = allViews.filter((view) => view.options[0]?.index === view.correctIndex).length;
    expect(correctFirst).toBeGreaterThan(allViews.length * 0.15);
    expect(correctFirst).toBeLessThan(allViews.length * 0.35);
  });
});

describe("routes", () => {
  it("builds paths with trailing slashes", () => {
    expect([homePath(), modulePath("pcep"), lessonPath("pcep", "pcep-1"), examPath("pcep")]).toEqual([
      "/", "/modules/pcep/", "/modules/pcep/lessons/pcep-1/", "/modules/pcep/quizzes/exam/",
    ]);
  });
});
