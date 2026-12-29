import type { Metadata } from "next";
import Link from "next/link";
import { LessonCheck } from "@/components/lesson-check";
import { LessonDoneButton } from "@/components/lesson-done-button";
import { LessonMission } from "@/components/lesson-mission";
import { LessonPoints } from "@/components/lesson-points";
import { InlineHtml, Prose } from "@/components/rich-text";
import { SiteHeader } from "@/components/site-header";
import { TrackScene } from "@/components/track-scene";
import { UnitErrorBoundary } from "@/components/unit-error-boundary";
import { lessonNeighbors, type Neighbor } from "@/content/lesson-neighbors";
import { getLesson, getModule, getQuiz, loadCourse } from "@/content/load-course";
import { toQuestionViews } from "@/content/quiz-view";
import { renderInline, renderText } from "@/content/render-markdown";
import { examPath, lessonPath, modulePath } from "@/lib/routes";

interface Params {
  readonly moduleId: string;
  readonly lessonId: string;
}

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return loadCourse().modules.flatMap((courseModule) =>
    courseModule.lessons.map((lesson) => ({ moduleId: courseModule.id, lessonId: lesson.id })),
  );
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { moduleId, lessonId } = await params;
  const lesson = getLesson(moduleId, lessonId);
  return { title: lesson.title, description: lesson.section };
}

const SECTIONS = [
  ["idea", "The big idea"],
  ["know", "What you need to know"],
  ["mission", "Mission"],
  ["tips", "Pro tips"],
  ["check", "Check yourself"],
] as const;

const neighborHref = (neighbor: Neighbor): string =>
  neighbor.kind === "exam" ? examPath(neighbor.moduleId) : lessonPath(neighbor.moduleId, neighbor.lessonId);

export default async function LessonPage({ params }: { params: Promise<Params> }) {
  const { moduleId, lessonId } = await params;
  const courseModule = getModule(moduleId);
  const lesson = getLesson(moduleId, lessonId);
  const position = courseModule.lessons.indexOf(lesson);
  const quiz = getQuiz(moduleId, `${lesson.id}-check`);
  const { previous, next } = lessonNeighbors(loadCourse(), lesson);
  const { exam } = courseModule;

  return (
    <>
      <SiteHeader
        crumbs={[
          { label: courseModule.title, href: modulePath(moduleId) },
          { label: `Lesson ${position + 1}`, href: lessonPath(moduleId, lesson.id) },
        ]}
      />
      <main id="main" className={`theme t-${moduleId} r${position % 3}`}>
        <section className="hero">
          <div className="wrap">
            <p className="kicker">
              {courseModule.title}, lesson {position + 1} of {courseModule.lessons.length}
            </p>
            <h1>{lesson.title}</h1>
            <p>{exam ? `${lesson.section}: ${lesson.weight} of the ${exam.code} exam` : lesson.section}</p>
            <nav className="page-nav" aria-label="On this page">
              <ul>
                {SECTIONS.map(([id, label]) => (
                  <li key={id}>
                    <a href={`#${id}`}>{label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <TrackScene trackId={moduleId} variant={position} />
        </section>

        <section className="band" aria-labelledby="idea">
          <div className="wrap">
            <h2 id="idea">The big idea</h2>
            <Prose className="lead" html={renderText(lesson.idea)} />
          </div>
        </section>

        <section className="band band-f3 teach" aria-labelledby="teach">
          <div className="wrap">
            <h2 id="teach">Trainer notes</h2>
            <Prose html={renderText(lesson.trainerNotes)} />
          </div>
        </section>

        <section className="band flush-top" aria-labelledby="know">
          <div className="wrap">
            <h2 id="know">What you need to know</h2>
            <LessonPoints points={lesson.points} showObjectives={exam !== null} />
          </div>
        </section>

        <section className="band band-f2" aria-labelledby="mission">
          <div className="wrap">
            <h2 id="mission">Mission: add this to Outpost 9</h2>
            <LessonMission steps={lesson.mission} />
          </div>
        </section>

        <section className="band band-f3">
          <div className="wrap two-col">
            <div>
              <h2 id="tips">Pro tips</h2>
              <ul className="plain-list">
                {lesson.tips.map((tip) => (
                  <li key={tip}>
                    <InlineHtml html={renderInline(tip)} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 id="breaks">When it breaks</h2>
              <ul className="plain-list">
                {lesson.troubleshooting.map((item) => (
                  <li key={item}>
                    <InlineHtml html={renderInline(item)} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="band band-f1" aria-labelledby="check">
          <div className="wrap">
            <h2 id="check">Check yourself</h2>
            <UnitErrorBoundary unit="quiz">
              <LessonCheck questions={toQuestionViews(quiz)} />
            </UnitErrorBoundary>
          </div>
        </section>

        <nav className="band" aria-label="Lesson">
          <div className="wrap lesson-nav">
            {previous ? (
              <Link className="btn" href={neighborHref(previous)}>
                Back: {previous.title}
              </Link>
            ) : (
              <span />
            )}
            <LessonDoneButton lessonId={lesson.id} />
            {next ? (
              <Link className="btn" href={neighborHref(next)}>
                Next: {next.title}
              </Link>
            ) : null}
          </div>
        </nav>
      </main>
    </>
  );
}
