const MIN_MINUTES = 5;
/** Pace used when the real exam publishes no time limit. */
const FALLBACK_MINUTES_PER_QUESTION = 1.5;

export interface ExamPace {
  /** Question count of the real exam. */
  readonly questionCount: number;
  /** Time limit of the real exam, or null when none is published. */
  readonly minutes: number | null;
}

/**
 * Minutes for a practice exam of `poolSize` questions at the real exam's pace,
 * never under 5.
 *
 * @throws RangeError when either count is not a positive whole number.
 */
export function practiceExamMinutes(exam: ExamPace, poolSize: number): number {
  if (!Number.isInteger(poolSize) || poolSize < 1) throw new RangeError(`Bad question pool size: ${poolSize}`);
  if (!Number.isInteger(exam.questionCount) || exam.questionCount < 1) {
    throw new RangeError(`Bad exam question count: ${exam.questionCount}`);
  }
  const realMinutes = exam.minutes ?? exam.questionCount * FALLBACK_MINUTES_PER_QUESTION;
  return Math.max(MIN_MINUTES, Math.round((realMinutes * poolSize) / exam.questionCount));
}

/** Format whole seconds as m:ss. Negative input shows as 0:00. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
