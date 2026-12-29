import { PROGRESS_FORMAT_VERSION, sortProgress, type ProgressState, type QuizResult } from "./progress-types";

/**
 * Checks a value of unknown origin (browser storage, a parsed file) against
 * the progress shape. Allowlist only: an unknown key fails. It checks shape
 * and ranges, and knows nothing about which IDs the course has.
 */

export type ValidationResult =
  | { readonly ok: true; readonly state: ProgressState }
  | { readonly ok: false; readonly problem: string };

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SEMVER = /^\d+\.\d+\.\d+$/;
/** The one timestamp form the app writes: Date.prototype.toISOString(). */
export const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const STATE_KEYS = ["completedLessons", "courseId", "courseVersion", "formatVersion", "quizResults"];
const RESULT_KEYS = ["answers", "bestPercent", "completedAt", "quizId", "score", "total"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;

const hasExactKeys = (value: Record<string, unknown>, keys: readonly string[]): boolean =>
  Object.keys(value).sort().join() === keys.join();

const isSlug = (value: unknown): value is string => typeof value === "string" && SLUG.test(value);
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

export function isIsoTimestamp(value: unknown): value is string {
  return typeof value === "string" && ISO_TIMESTAMP.test(value) && !Number.isNaN(Date.parse(value));
}

function checkResult(value: unknown, at: string): string | null {
  if (!isRecord(value) || !hasExactKeys(value, RESULT_KEYS)) return `${at} must have exactly the keys ${RESULT_KEYS.join(", ")}`;
  if (!isSlug(value.quizId)) return `${at}.quizId must be a lowercase slug`;
  if (!isCount(value.total) || value.total < 1) return `${at}.total must be a whole number of 1 or more`;
  if (!isCount(value.score) || value.score > value.total) return `${at}.score must be a whole number from 0 to total`;
  if (!isCount(value.bestPercent) || value.bestPercent > 100) return `${at}.bestPercent must be a whole number from 0 to 100`;
  if (!isIsoTimestamp(value.completedAt)) return `${at}.completedAt must be an ISO 8601 UTC time`;
  if (!isRecord(value.answers)) return `${at}.answers must be an object`;
  const answers = Object.entries(value.answers);
  if (answers.length > value.total) return `${at}.answers has more entries than total`;
  for (const [id, option] of answers) {
    if (!SLUG.test(id) || !isCount(option)) return `${at}.answers.${id} must map a question ID to an option number`;
  }
  return null;
}

function firstDuplicate(values: readonly string[]): string | undefined {
  return values.find((value, position) => values.indexOf(value) !== position);
}

export function validateProgressState(value: unknown): ValidationResult {
  const fail = (problem: string): ValidationResult => ({ ok: false, problem });
  if (!isRecord(value) || !hasExactKeys(value, STATE_KEYS)) return fail(`state must have exactly the keys ${STATE_KEYS.join(", ")}`);
  if (value.formatVersion !== PROGRESS_FORMAT_VERSION) return fail(`formatVersion must be ${PROGRESS_FORMAT_VERSION}`);
  if (!isSlug(value.courseId)) return fail("courseId must be a lowercase slug");
  if (typeof value.courseVersion !== "string" || !SEMVER.test(value.courseVersion)) return fail("courseVersion must look like 1.2.3");
  if (!Array.isArray(value.completedLessons) || !value.completedLessons.every(isSlug)) return fail("completedLessons must be a list of lowercase slugs");
  const lessons = value.completedLessons as string[];
  const repeatedLesson = firstDuplicate(lessons);
  if (repeatedLesson !== undefined) return fail(`completedLessons lists ${repeatedLesson} twice`);
  if (!Array.isArray(value.quizResults)) return fail("quizResults must be a list");
  for (const [position, result] of value.quizResults.entries()) {
    const problem = checkResult(result, `quizResults[${position}]`);
    if (problem !== null) return fail(problem);
  }
  const results = value.quizResults as QuizResult[];
  const repeatedQuiz = firstDuplicate(results.map((result) => result.quizId));
  if (repeatedQuiz !== undefined) return fail(`quizResults lists ${repeatedQuiz} twice`);

  return {
    ok: true,
    state: sortProgress({
      formatVersion: PROGRESS_FORMAT_VERSION,
      courseId: value.courseId,
      courseVersion: value.courseVersion,
      completedLessons: lessons,
      quizResults: results.map((result) => ({ ...result, answers: { ...result.answers } })),
    }),
  };
}
