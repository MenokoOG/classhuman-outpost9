/**
 * The few course facts the progress units need in the browser: which IDs
 * exist and what to call them. Built from the content at build time.
 */

export interface LessonIndex {
  readonly id: string;
  readonly title: string;
  /** Option count of each question, in order. Question n has the ID `<lessonId>-q<n>`. */
  readonly optionCounts: readonly number[];
}

export interface ModuleIndex {
  readonly id: string;
  readonly title: string;
  /** The practice exam's quiz ID. Null for a module with no exam. */
  readonly examId: string | null;
  readonly lessons: readonly LessonIndex[];
}

export interface CourseIndex {
  readonly id: string;
  readonly version: string;
  readonly modules: readonly ModuleIndex[];
}

/** The quiz ID of a module's practice exam, as progress records it. */
export const examQuizId = (moduleId: string): string => `${moduleId}-exam`;

/** The ID of question n (from 1) of a lesson. */
export const questionId = (lessonId: string, position: number): string => `${lessonId}-q${position}`;

export const allLessons = (index: CourseIndex): LessonIndex[] => index.modules.flatMap((courseModule) => courseModule.lessons);

/** Question ID to option count, for one practice exam. Undefined when the course has no such exam. */
export function examQuestions(index: CourseIndex, quizId: string): Map<string, number> | undefined {
  const courseModule = index.modules.find((candidate) => candidate.examId === quizId);
  if (!courseModule) return undefined;
  const questions = new Map<string, number>();
  for (const lesson of courseModule.lessons) {
    lesson.optionCounts.forEach((count, position) => questions.set(questionId(lesson.id, position + 1), count));
  }
  return questions;
}
