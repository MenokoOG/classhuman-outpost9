"use client";

import { examQuizId } from "@/progress/course-index";
import { useCourseIndex, useProgress } from "./progress-provider";

/** The small progress marks inside one track section. Each reads the shared progress store. */

/** A bar of lessons done in one module. */
export function TrackProgress({ moduleId, moduleTitle }: { moduleId: string; moduleTitle: string }) {
  const { course } = useCourseIndex();
  const done = new Set(useProgress().state.completedLessons);
  const lessons = course.modules.find((courseModule) => courseModule.id === moduleId)?.lessons ?? [];
  const doneCount = lessons.filter((lesson) => done.has(lesson.id)).length;
  return (
    <progress className="track-bar" max={lessons.length} value={doneCount} aria-label={`${moduleTitle}: ${doneCount} of ${lessons.length} lessons done`} />
  );
}

/** The lesson's number in its list, or a check mark once it is done. */
export function LessonMark({ lessonId, number }: { lessonId: string; number: number }) {
  const done = useProgress().state.completedLessons.includes(lessonId);
  return done ? (
    <span className="num is-done">
      <span aria-hidden="true">✓</span>
      <span className="visually-hidden">Done: </span>
    </span>
  ) : (
    <span className="num" aria-hidden="true">
      {number}
    </span>
  );
}

/** ": best 82%" after a practice exam link, once the exam has been taken. */
export function BestScore({ moduleId }: { moduleId: string }) {
  const result = useProgress().state.quizResults.find((candidate) => candidate.quizId === examQuizId(moduleId));
  return result ? <>: best {result.bestPercent}%</> : null;
}
