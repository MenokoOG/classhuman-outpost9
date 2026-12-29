import { fileErrors, type ProgressFileError } from "./progress-file-errors";
import { LESSONS_HEADING, QUIZZES_HEADING, RESULT_FIELDS, TITLE_LINE } from "./progress-file-format";

/** A quiz result as the file's lines give it, before the state validator sees it. */
export interface RawQuizResult {
  quizId: string;
  score?: number;
  total?: number;
  bestPercent?: number;
  completedAt?: string;
  answers: Record<string, number>;
}

export type SectionsResult =
  | { readonly ok: true; readonly completedLessons: string[]; readonly quizResults: RawQuizResult[] }
  | { readonly ok: false; readonly error: ProgressFileError };

const ID = "[a-z0-9]+(?:-[a-z0-9]+)*";
const NUMBER = "0|[1-9][0-9]{0,5}";
const LESSON_ITEM = new RegExp(`^- (${ID}): .+$`);
const QUIZ_HEADING = new RegExp(`^### (${ID})$`);
const NUMBER_FIELD = new RegExp(`^- (score|total|bestPercent): (${NUMBER})$`);
const TIME_FIELD = /^- completedAt: (\S+)$/;
const ANSWER_ITEM = new RegExp(`^- answer (${ID}): (${NUMBER})$`);

type Stage = "title" | "notes" | "lessons" | "quizzes";

/**
 * Read the Markdown body line by line. Blank lines are skipped. Every other
 * line must be the next thing the format allows, so a heading this version
 * does not know, such as "## Lab code", is rejected.
 */
export function parseProgressSections(lines: readonly string[], bodyStart: number): SectionsResult {
  const completedLessons: string[] = [];
  const quizResults: RawQuizResult[] = [];
  let stage: Stage = "title";
  let open: RawQuizResult | null = null;
  let fieldsRead = 0;

  for (let index = bodyStart; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const bad: SectionsResult = { ok: false, error: fileErrors.badSection(index + 1) };
    if (line === "") continue;

    if (stage === "title") {
      if (line !== TITLE_LINE) return bad;
      stage = "notes";
    } else if (stage === "notes") {
      if (line.startsWith("> ")) continue;
      if (line !== LESSONS_HEADING) return bad;
      stage = "lessons";
    } else if (stage === "lessons") {
      if (line === QUIZZES_HEADING) {
        stage = "quizzes";
        continue;
      }
      const item = LESSON_ITEM.exec(line);
      if (!item?.[1]) return bad;
      completedLessons.push(item[1]);
    } else {
      const heading = QUIZ_HEADING.exec(line);
      if (heading?.[1]) {
        if (open !== null && fieldsRead < RESULT_FIELDS.length) return bad;
        open = { quizId: heading[1], answers: {} };
        quizResults.push(open);
        fieldsRead = 0;
        continue;
      }
      if (open === null) return bad;
      const expected = RESULT_FIELDS[fieldsRead];
      if (expected !== undefined) {
        const number = NUMBER_FIELD.exec(line);
        const time = TIME_FIELD.exec(line);
        if (expected === "completedAt" && time?.[1]) open.completedAt = time[1];
        else if (expected !== "completedAt" && number?.[1] === expected) open[expected] = Number(number[2]);
        else return bad;
        fieldsRead += 1;
        continue;
      }
      const answer = ANSWER_ITEM.exec(line);
      if (!answer?.[1] || Object.hasOwn(open.answers, answer[1])) return bad;
      open.answers[answer[1]] = Number(answer[2]);
    }
  }

  const complete = stage === "quizzes" && (open === null || fieldsRead === RESULT_FIELDS.length);
  if (!complete) return { ok: false, error: fileErrors.badSection(null) };
  return { ok: true, completedLessons, quizResults };
}
