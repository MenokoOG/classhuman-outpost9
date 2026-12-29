import { describe, expect, it } from "vitest";
import { ContentError } from "@/content/content-errors";
import type { Course, Lesson, Module, Question, Quiz } from "@/content/types";
import { validateCourse } from "@/content/validate-course";

type Deep<T> = { -readonly [K in keyof T]: T[K] extends readonly (infer U)[] ? Deep<U>[] : T[K] };

function question(id: string): Deep<Question> {
  return { id, prompt: "Prompt?", options: ["a", "b"], correctIndex: 0, explanation: "Why." };
}
function lesson(id: string, order: number): Deep<Lesson> {
  return {
    id, moduleId: "m", title: "Lesson", order, section: "S", weight: "10%", idea: "Idea.", trainerNotes: "Notes.",
    points: [{ title: "Point", objectives: [], blocks: [{ kind: "text", markdown: "Text." }] }],
    mission: [], tips: [], troubleshooting: [],
  };
}
function quiz(lessonId: string): Deep<Quiz> {
  return { id: `${lessonId}-check`, moduleId: "m", lessonId, questions: [question(`${lessonId}-q1`)] };
}
function validCourse(): Deep<Course> {
  const courseModule: Deep<Module> = {
    id: "m", title: "Module", subtitle: "Sub", order: 1, exam: null, blurb: "Blurb.",
    lessons: [lesson("m-1", 1), lesson("m-2", 2)], quizzes: [quiz("m-1"), quiz("m-2")],
  };
  return { id: "course", version: "1.0.0", title: "Course", pitch: "P", howItWorks: [], setup: [], aboutExams: "A", modules: [courseModule] };
}

/** Build a valid course, break one thing, and expect the validator to name it. */
function expectFault(breakIt: (course: Deep<Course>, courseModule: Deep<Module>) => void, message: RegExp): void {
  const course = validCourse();
  breakIt(course, course.modules[0] as Deep<Module>);
  expect(() => validateCourse(course)).toThrow(ContentError);
  expect(() => validateCourse(course)).toThrow(message);
}

describe("validateCourse", () => {
  it("accepts a valid course", () => {
    expect(() => validateCourse(validCourse())).not.toThrow();
  });

  it("rejects a missing field", () => {
    expectFault((_c, m) => { (m.lessons[0] as Deep<Lesson>).title = " "; }, /lesson m-1: title: missing/);
    expectFault((c) => { c.title = ""; }, /course: title/);
    expectFault((_c, m) => { m.blurb = ""; }, /blurb/);
    expectFault((_c, m) => { (m.lessons[0] as Deep<Lesson>).idea = ""; }, /idea/);
    expectFault((_c, m) => { (m.quizzes[0] as Deep<Quiz>).questions[0] = { ...question("m-1-q1"), explanation: "" }; }, /explanation/);
    expectFault((_c, m) => { (m.lessons[0] as Deep<Lesson>).points[0] = { title: "Empty", objectives: [], blocks: [] }; }, /point is empty/);
  });

  it("rejects a duplicate ID", () => {
    expectFault((_c, m) => { (m.lessons[1] as Deep<Lesson>).id = "m-1"; }, /duplicate id "m-1"/);
    expectFault((_c, m) => { (m.quizzes[1] as Deep<Quiz>).id = "m-1-check"; }, /duplicate id "m-1-check"/);
    expectFault((_c, m) => { (m.quizzes[0] as Deep<Quiz>).questions.push(question("m-1-q1")); }, /duplicate id "m-1-q1"/);
    expectFault((c, m) => { c.modules.push({ ...m, order: 2 }); }, /duplicate id "m"/);
  });

  it("rejects a broken link between units", () => {
    expectFault((_c, m) => { (m.quizzes[0] as Deep<Quiz>).lessonId = "m-9"; }, /no lesson "m-9"/);
    expectFault((_c, m) => { m.quizzes.pop(); }, /lesson m-2: quiz: the lesson has no quiz/);
    expectFault((_c, m) => { (m.quizzes[1] as Deep<Quiz>).lessonId = "m-1"; }, /already has a quiz/);
    expectFault((_c, m) => { (m.quizzes[0] as Deep<Quiz>).questions[0] = question("other-q1"); }, /must start with "m-1-q"/);
  });

  it("rejects an ID that is not a lowercase slug", () => {
    expectFault((_c, m) => { (m.lessons[0] as Deep<Lesson>).id = "M_1"; }, /not a lowercase slug/);
  });

  it("rejects a bad question", () => {
    expectFault((_c, m) => { (m.quizzes[0] as Deep<Quiz>).questions[0] = { ...question("m-1-q1"), options: ["a"] }; }, /at least 2 options/);
    expectFault((_c, m) => { (m.quizzes[0] as Deep<Quiz>).questions[0] = { ...question("m-1-q1"), correctIndex: 2 }; }, /correct option does not exist/);
    expectFault((_c, m) => { (m.quizzes[0] as Deep<Quiz>).questions[0] = { ...question("m-1-q1"), options: ["a", "a"] }; }, /same text/);
    expectFault((_c, m) => { (m.quizzes[0] as Deep<Quiz>).questions = []; }, /no questions/);
  });

  it("rejects an empty course, an empty module and a repeated order", () => {
    expectFault((c) => { c.modules = []; }, /no modules/);
    expectFault((_c, m) => { m.lessons = []; }, /no lessons/);
    expectFault((_c, m) => { (m.lessons[1] as Deep<Lesson>).order = 1; }, /repeats order 1/);
  });
});
