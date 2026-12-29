import { allLessons, examQuestions, type CourseIndex } from "./course-index";
import type { ProgressState } from "./progress-types";

/**
 * The lesson, quiz and question IDs in a state that the course does not have,
 * sorted, each once. An empty list means every ID is known.
 */
export function findUnknownItems(state: ProgressState, index: CourseIndex): string[] {
  const lessonIds = new Set(allLessons(index).map((lesson) => lesson.id));
  const unknown = new Set<string>();
  for (const lessonId of state.completedLessons) {
    if (!lessonIds.has(lessonId)) unknown.add(lessonId);
  }
  for (const result of state.quizResults) {
    const questions = examQuestions(index, result.quizId);
    if (!questions) {
      unknown.add(result.quizId);
      continue;
    }
    for (const id of Object.keys(result.answers)) {
      if (!questions.has(id)) unknown.add(id);
    }
  }
  return [...unknown].sort();
}
