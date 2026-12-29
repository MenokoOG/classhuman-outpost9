import Link from "next/link";
import type { Module } from "@/content/types";
import { examPath, lessonPath, modulePath } from "@/lib/routes";
import { BestScore, LessonMark, TrackProgress } from "./track-progress";

interface TrackSectionProps {
  readonly courseModule: Module;
  /** Alternate bands use the accent background, as the artifact's home page does. */
  readonly alt?: boolean;
  /** Heading level for the track name. The module page already has an h1. */
  readonly linkTitle?: boolean;
}

/** One track: its exam facts, blurb, progress bar, practice exam link and lesson list. */
export function TrackSection({ courseModule, alt = false, linkTitle = true }: TrackSectionProps) {
  const { exam } = courseModule;
  return (
    <section className={`track t-${courseModule.id} r0${alt ? " alt" : ""}`} aria-labelledby={`track-${courseModule.id}`}>
      <div className="wrap track-grid">
        <div>
          <h2 id={`track-${courseModule.id}`}>
            {linkTitle ? <Link href={modulePath(courseModule.id)}>{courseModule.title}</Link> : courseModule.title}
          </h2>
          <h3>{courseModule.subtitle}</h3>
          <ul className="facts">
            {exam ? (
              <>
                <li>{exam.code}</li>
                <li>{exam.questionCount} questions</li>
                {exam.minutes === null ? null : <li>{exam.minutes} minutes</li>}
                <li>{exam.passPercent}% to pass</li>
              </>
            ) : (
              <li>No exam</li>
            )}
          </ul>
          <p>{courseModule.blurb}</p>
          <TrackProgress moduleId={courseModule.id} moduleTitle={courseModule.title} />
          {exam ? (
            <Link className="btn" href={examPath(courseModule.id)}>
              Practice exam
              <BestScore moduleId={courseModule.id} />
            </Link>
          ) : null}
        </div>
        <ol className="chips">
          {courseModule.lessons.map((lesson, index) => (
            <li key={lesson.id}>
              <Link href={lessonPath(courseModule.id, lesson.id)}>
                <LessonMark lessonId={lesson.id} number={index + 1} />
                <span>{lesson.title}</span>
                <span className="weight">{lesson.weight}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
