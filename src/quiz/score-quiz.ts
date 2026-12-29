/** Pure quiz scoring. No browser calls, no content loading. */

export interface ScorableQuestion {
  readonly id: string;
  readonly correctIndex: number;
  /** Used to group exam results by lesson. */
  readonly groupId?: string;
}

/** Question ID to the index of the chosen option. A missing key means unanswered. */
export type Answers = Readonly<Record<string, number>>;

export type QuestionResult = "correct" | "wrong" | "unanswered";

export interface QuizScore {
  readonly score: number;
  readonly total: number;
  /** Whole percent, rounded. */
  readonly percent: number;
  readonly results: Readonly<Record<string, QuestionResult>>;
  readonly unanswered: readonly string[];
}

export interface GroupScore {
  readonly groupId: string;
  readonly score: number;
  readonly total: number;
}

/**
 * Score a set of questions. An unanswered question counts as not correct.
 *
 * @throws RangeError when there are no questions, so a percent is never made from nothing.
 */
export function scoreQuiz(questions: readonly ScorableQuestion[], answers: Answers): QuizScore {
  if (questions.length === 0) throw new RangeError("Cannot score a quiz with no questions");
  const results: Record<string, QuestionResult> = {};
  const unanswered: string[] = [];
  let score = 0;
  for (const question of questions) {
    const chosen = Object.hasOwn(answers, question.id) ? answers[question.id] : undefined;
    if (chosen === undefined) {
      results[question.id] = "unanswered";
      unanswered.push(question.id);
    } else if (chosen === question.correctIndex) {
      results[question.id] = "correct";
      score += 1;
    } else {
      results[question.id] = "wrong";
    }
  }
  return { score, total: questions.length, percent: Math.round((100 * score) / questions.length), results, unanswered };
}

/** Right answers per group, in the order groups first appear. Questions with no group are left out. */
export function scoreByGroup(questions: readonly ScorableQuestion[], answers: Answers): GroupScore[] {
  const groups = new Map<string, { score: number; total: number }>();
  for (const question of questions) {
    if (question.groupId === undefined) continue;
    const group = groups.get(question.groupId) ?? { score: 0, total: 0 };
    group.total += 1;
    if (Object.hasOwn(answers, question.id) && answers[question.id] === question.correctIndex) group.score += 1;
    groups.set(question.groupId, group);
  }
  return [...groups].map(([groupId, group]) => ({ groupId, ...group }));
}
