/**
 * Progress state: what the browser saves and what the progress file carries.
 * The shape is versioned by PROGRESS_FORMAT_VERSION and the storage key.
 */

export const PROGRESS_FORMAT_VERSION = 1;

/** One key per format version. The namespace keeps it apart from other sites on the same github.io origin. */
export const PROGRESS_STORAGE_KEY = "classhuman-outpost9:progress:v1";

/** The latest attempt at one practice exam, plus the best percent of all attempts. */
export interface QuizResult {
  readonly quizId: string;
  /** Right answers in the latest attempt. */
  readonly score: number;
  readonly total: number;
  /** Best whole percent across every attempt. */
  readonly bestPercent: number;
  /** Question ID to the chosen option's ID. A missing key means unanswered. */
  readonly answers: Readonly<Record<string, number>>;
  /** When the latest attempt was scored. ISO 8601, UTC, with milliseconds. */
  readonly completedAt: string;
}

export interface ProgressState {
  readonly formatVersion: typeof PROGRESS_FORMAT_VERSION;
  readonly courseId: string;
  /** Content version when the state was last written. */
  readonly courseVersion: string;
  /** Lesson IDs, sorted. */
  readonly completedLessons: readonly string[];
  /** Sorted by quiz ID. */
  readonly quizResults: readonly QuizResult[];
}

/** What a finished practice exam hands to the store. The store works out bestPercent. */
export interface QuizAttempt {
  readonly quizId: string;
  readonly score: number;
  readonly total: number;
  readonly answers: Readonly<Record<string, number>>;
}

export function emptyProgress(courseId: string, courseVersion: string): ProgressState {
  return { formatVersion: PROGRESS_FORMAT_VERSION, courseId, courseVersion, completedLessons: [], quizResults: [] };
}

/** True when nothing has been recorded. */
export function isEmptyProgress(state: ProgressState): boolean {
  return state.completedLessons.length === 0 && state.quizResults.length === 0;
}

const byCodePoint = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** The same state with its arrays in the fixed order: lessons by ID, results by quiz ID. */
export function sortProgress(state: ProgressState): ProgressState {
  return {
    ...state,
    completedLessons: [...state.completedLessons].sort(byCodePoint),
    quizResults: [...state.quizResults].sort((a, b) => byCodePoint(a.quizId, b.quizId)),
  };
}
