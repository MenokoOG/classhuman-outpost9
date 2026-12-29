import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExamRunner } from "@/components/exam-runner";
import { SiteHeader } from "@/components/site-header";
import { TrackScene } from "@/components/track-scene";
import { UnitErrorBoundary } from "@/components/unit-error-boundary";
import { getModule, loadCourse } from "@/content/load-course";
import { toQuestionViews } from "@/content/quiz-view";
import { EXAM_QUIZ_ID, examPath, lessonPath, modulePath } from "@/lib/routes";
import { examQuizId } from "@/progress/course-index";
import { practiceExamMinutes } from "@/quiz/exam-time";

interface Params {
  readonly moduleId: string;
  readonly quizId: string;
}

export const dynamicParams = false;

/** One practice exam per module that has a real exam. Lesson quizzes live on their lesson pages. */
export function generateStaticParams(): Params[] {
  return loadCourse()
    .modules.filter((courseModule) => courseModule.exam !== null)
    .map((courseModule) => ({ moduleId: courseModule.id, quizId: EXAM_QUIZ_ID }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const courseModule = getModule((await params).moduleId);
  return { title: `Practice exam: ${courseModule.title}`, description: `Practice for ${courseModule.exam?.code ?? "the exam"}.` };
}

export default async function ExamPage({ params }: { params: Promise<Params> }) {
  const { moduleId, quizId } = await params;
  const courseModule = getModule(moduleId);
  const { exam } = courseModule;
  if (quizId !== EXAM_QUIZ_ID || exam === null) notFound();

  const questions = courseModule.quizzes.flatMap(toQuestionViews);
  const minutes = practiceExamMinutes(exam, questions.length);
  const pace = exam.minutes === null
    ? `The real one has ${exam.questionCount} questions. Confirm its time limit before you book.`
    : `That's the real exam's pace, and the real one has ${exam.questionCount} questions.`;

  return (
    <>
      <SiteHeader
        crumbs={[
          { label: courseModule.title, href: modulePath(moduleId) },
          { label: "Practice exam", href: examPath(moduleId) },
        ]}
      />
      <main id="main" className={`theme t-${moduleId} r1`}>
        <section className="hero">
          <div className="wrap">
            <p className="kicker">{exam.code}</p>
            <h1>Practice exam</h1>
            <p>
              {questions.length} original questions in {minutes} minutes. {pace} The real pass mark is {exam.passPercent}%. Aim for 85%.
            </p>
          </div>
          <TrackScene trackId={moduleId} variant={2} />
        </section>
        <section className="band">
          <div className="wrap">
            <UnitErrorBoundary unit="quiz">
              <ExamRunner
                quizId={examQuizId(moduleId)}
                questions={questions}
                lessons={courseModule.lessons.map((lesson) => ({ id: lesson.id, title: lesson.title, href: lessonPath(moduleId, lesson.id) }))}
                minutes={minutes}
                passPercent={exam.passPercent}
              />
            </UnitErrorBoundary>
          </div>
        </section>
      </main>
    </>
  );
}
