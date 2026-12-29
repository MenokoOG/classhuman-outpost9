import { ContentError } from "./content-errors";
import type { Course, Lesson, Module, Quiz } from "./types";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MIN_OPTIONS = 2;

/**
 * Check the whole course for the faults a single file cannot show:
 * malformed or duplicate IDs, empty required text, and broken links
 * between modules, lessons and quizzes.
 *
 * @throws ContentError on the first fault. The build fails on it.
 */
export function validateCourse(course: Course): void {
  const seen = new Set<string>();
  const claim = (id: string, where: string): void => {
    if (!SLUG.test(id)) throw new ContentError(where, "id", `"${id}" is not a lowercase slug`);
    if (seen.has(id)) throw new ContentError(where, "id", `duplicate id "${id}"`);
    seen.add(id);
  };

  claim(course.id, "course");
  requireText(course.title, "course", "title");
  if (course.modules.length === 0) throw new ContentError("course", "modules", "the course has no modules");
  requireUniqueOrder(course.modules, "course");

  for (const courseModule of course.modules) {
    claim(courseModule.id, `module ${courseModule.id}`);
    validateModule(courseModule, claim);
  }
}

function validateModule(courseModule: Module, claim: (id: string, where: string) => void): void {
  const where = `module ${courseModule.id}`;
  requireText(courseModule.title, where, "title");
  requireText(courseModule.blurb, where, "blurb");
  if (courseModule.lessons.length === 0) throw new ContentError(where, "lessons", "the module has no lessons");
  requireUniqueOrder(courseModule.lessons, where);

  const lessonIds = new Set<string>();
  for (const lesson of courseModule.lessons) {
    claim(lesson.id, `lesson ${lesson.id}`);
    validateLesson(lesson);
    lessonIds.add(lesson.id);
  }

  const quizzed = new Set<string>();
  for (const quiz of courseModule.quizzes) {
    claim(quiz.id, `quiz ${quiz.id}`);
    if (!lessonIds.has(quiz.lessonId)) {
      throw new ContentError(`quiz ${quiz.id}`, "lesson", `no lesson "${quiz.lessonId}" in module ${courseModule.id}`);
    }
    if (quizzed.has(quiz.lessonId)) {
      throw new ContentError(`quiz ${quiz.id}`, "lesson", `lesson "${quiz.lessonId}" already has a quiz`);
    }
    quizzed.add(quiz.lessonId);
    validateQuiz(quiz, claim);
  }
  for (const lessonId of lessonIds) {
    if (!quizzed.has(lessonId)) throw new ContentError(`lesson ${lessonId}`, "quiz", "the lesson has no quiz");
  }
}

function validateLesson(lesson: Lesson): void {
  const where = `lesson ${lesson.id}`;
  requireText(lesson.title, where, "title");
  requireText(lesson.idea, where, "idea");
  for (const point of lesson.points) {
    requireText(point.title, where, "point title");
    if (point.blocks.length === 0) throw new ContentError(where, `point "${point.title}"`, "the point is empty");
  }
}

function validateQuiz(quiz: Quiz, claim: (id: string, where: string) => void): void {
  const where = `quiz ${quiz.id}`;
  if (quiz.questions.length === 0) throw new ContentError(where, "questions", "the quiz has no questions");
  for (const question of quiz.questions) {
    claim(question.id, where);
    if (!question.id.startsWith(`${quiz.lessonId}-q`)) {
      throw new ContentError(where, question.id, `a question id must start with "${quiz.lessonId}-q"`);
    }
    requireText(question.prompt, where, `${question.id} prompt`);
    requireText(question.explanation, where, `${question.id} explanation`);
    if (question.options.length < MIN_OPTIONS) {
      throw new ContentError(where, question.id, `needs at least ${MIN_OPTIONS} options`);
    }
    if (new Set(question.options).size !== question.options.length) {
      throw new ContentError(where, question.id, "two options have the same text");
    }
    if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= question.options.length) {
      throw new ContentError(where, question.id, "the correct option does not exist");
    }
  }
}

function requireText(value: string, where: string, field: string): void {
  if (value.trim() === "") throw new ContentError(where, field, "missing");
}

function requireUniqueOrder(items: readonly { order: number; id: string }[], where: string): void {
  const orders = new Set<number>();
  for (const item of items) {
    if (orders.has(item.order)) throw new ContentError(where, "order", `"${item.id}" repeats order ${item.order}`);
    orders.add(item.order);
  }
}
