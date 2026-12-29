"use client";

import { useProgress, useProgressStore } from "./progress-provider";

/** Marks one lesson done, or undoes it. The words match the artifact. */
export function LessonDoneButton({ lessonId }: { lessonId: string }) {
  const store = useProgressStore();
  const done = useProgress().state.completedLessons.includes(lessonId);
  return (
    <button type="button" onClick={() => (done ? store.unmarkLessonComplete(lessonId) : store.markLessonComplete(lessonId))}>
      {done ? "Done ✓ (undo)" : "Mark lesson done"}
    </button>
  );
}
