import { toCourseIndex } from "@/content/course-index";
import type { Course } from "@/content/types";
import { webCryptoSha256 } from "@/lib/sha256";
import { examQuizId } from "@/progress/course-index";
import { PROGRESS_FORMAT_VERSION, type ProgressState } from "@/progress/progress-types";
import { parseProgressFile } from "./parse-progress";
import { progressFileName, serializeProgress } from "./serialize-progress";

/** Fixed times, so every build writes the same example. */
const EXPORTED_AT = new Date("2026-12-29T12:00:00.000Z");
const COMPLETED_AT = "2026-12-29T11:58:03.120Z";
const ANSWERED = 2;
/**
 * progressFileName reads the local date. This is the UTC date of EXPORTED_AT as a local date,
 * so the name is the same in every time zone and matches the exportedAt line in the file.
 */
const EXPORTED_ON = new Date(EXPORTED_AT.getUTCFullYear(), EXPORTED_AT.getUTCMonth(), EXPORTED_AT.getUTCDate());

export interface ExampleProgressFile {
  readonly fileName: string;
  readonly text: string;
}

/**
 * Build time only. A short, real progress file for the explainer: the first
 * lesson done, and the first practice exam scored with two questions answered.
 * It is written by the same code as a download and read back by the same code
 * as an import, so the page cannot show a file the course would reject.
 *
 * @throws Error when the course has no practice exam to show, when there is no SHA-256, or when the example does not read back.
 */
export async function buildExampleProgressFile(course: Course, appVersion: string): Promise<ExampleProgressFile> {
  const courseModule = course.modules.find((candidate) => candidate.exam !== null && candidate.lessons.length > 0);
  const firstLesson = courseModule?.lessons[0];
  const questions = courseModule?.quizzes.flatMap((quiz) => quiz.questions) ?? [];
  if (!courseModule || !firstLesson || questions.length < ANSWERED) {
    throw new Error("The example progress file needs a track with a lesson and a practice exam.");
  }
  const hash = webCryptoSha256();
  if (!hash) throw new Error("The example progress file needs SHA-256 from Web Crypto at build time.");

  const state: ProgressState = {
    formatVersion: PROGRESS_FORMAT_VERSION,
    courseId: course.id,
    courseVersion: course.version,
    completedLessons: [firstLesson.id],
    quizResults: [
      {
        quizId: examQuizId(courseModule.id),
        score: ANSWERED,
        total: questions.length,
        bestPercent: Math.round((100 * ANSWERED) / questions.length),
        answers: Object.fromEntries(questions.slice(0, ANSWERED).map((question) => [question.id, question.correctIndex])),
        completedAt: COMPLETED_AT,
      },
    ],
  };
  const titles = new Map(courseModule.lessons.map((lesson) => [lesson.id, lesson.title]));
  const text = await serializeProgress(state, { appVersion, exportedAt: EXPORTED_AT, lessonTitle: (id) => titles.get(id), hash });

  const readBack = await parseProgressFile(new TextEncoder().encode(text), { hash, course: toCourseIndex(course) });
  if (!readBack.ok) throw new Error(`The example progress file does not read back: ${readBack.error.code}`);
  return { fileName: progressFileName(EXPORTED_ON), text };
}
