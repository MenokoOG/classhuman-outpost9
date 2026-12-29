"use client";

import Link from "next/link";
import { lessonPath } from "@/lib/routes";
import { useCourseIndex, useProgress } from "./progress-provider";

/** The home hero's count of lessons done and the button to the first lesson not done yet. */
export function CourseProgress() {
  const { course } = useCourseIndex();
  const done = new Set(useProgress().state.completedLessons);
  const lessons = course.modules.flatMap((courseModule) => courseModule.lessons.map((lesson) => ({ ...lesson, moduleId: courseModule.id })));
  const doneCount = lessons.filter((lesson) => done.has(lesson.id)).length;
  const next = lessons.find((lesson) => !done.has(lesson.id)) ?? lessons[0];
  return (
    <>
      <p className="lessons-done">
        {doneCount} of {lessons.length} lessons done
      </p>
      {next ? (
        <Link className="btn" href={lessonPath(next.moduleId, next.id)}>
          {doneCount > 0 ? "Continue" : "Start"}: {next.title}
        </Link>
      ) : null}
    </>
  );
}
