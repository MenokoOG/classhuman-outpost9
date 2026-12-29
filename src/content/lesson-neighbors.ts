import type { Course, Lesson } from "./types";

export type Neighbor =
  | { readonly kind: "lesson"; readonly moduleId: string; readonly lessonId: string; readonly title: string }
  | { readonly kind: "exam"; readonly moduleId: string; readonly title: string };

export interface LessonNeighbors {
  readonly previous: Neighbor | null;
  readonly next: Neighbor | null;
}

const EXAM_TITLE = "Practice exam";

/**
 * Where "Back" and "Next" lead from a lesson. Lessons run across modules in
 * course order. The last lesson of a module with an exam leads to that exam.
 */
export function lessonNeighbors(course: Course, lesson: Lesson): LessonNeighbors {
  const all = course.modules.flatMap((courseModule) => courseModule.lessons);
  const position = all.findIndex((candidate) => candidate.id === lesson.id);
  const owner = course.modules.find((courseModule) => courseModule.id === lesson.moduleId);
  const isLastInModule = owner?.lessons.at(-1)?.id === lesson.id;

  const before = position > 0 ? all[position - 1] : undefined;
  const after = position >= 0 ? all[position + 1] : undefined;
  const next: Neighbor | null =
    isLastInModule && owner?.exam ? { kind: "exam", moduleId: owner.id, title: EXAM_TITLE } : after ? toNeighbor(after) : null;
  return { previous: before ? toNeighbor(before) : null, next };
}

function toNeighbor(lesson: Lesson): Neighbor {
  return { kind: "lesson", moduleId: lesson.moduleId, lessonId: lesson.id, title: lesson.title };
}
