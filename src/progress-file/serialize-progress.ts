import { sortProgress, type ProgressState } from "@/progress/progress-types";
import { canonicalProgressJson } from "./canonical-json";
import {
  FILE_FORMAT,
  FILE_FORMAT_VERSION,
  HEADER_FENCE,
  LESSONS_HEADING,
  NOTE_LINES,
  QUIZZES_HEADING,
  TITLE_LINE,
  type Sha256,
} from "./progress-file-format";

export interface SerializeOptions {
  readonly appVersion: string;
  readonly exportedAt: Date;
  /** The title to print next to a lesson ID. For people only. */
  readonly lessonTitle: (lessonId: string) => string | undefined;
  readonly hash: Sha256;
}

const UNKNOWN_LESSON = "not in this version of the course";

/** Write progress as a version 1 progress file. The Markdown sections are the data. */
export async function serializeProgress(state: ProgressState, options: SerializeOptions): Promise<string> {
  const sorted = sortProgress(state);
  const checksum = await options.hash(canonicalProgressJson(sorted));
  const lines = [
    HEADER_FENCE,
    `format: ${FILE_FORMAT}`,
    `formatVersion: ${FILE_FORMAT_VERSION}`,
    `courseId: ${sorted.courseId}`,
    `courseVersion: ${sorted.courseVersion}`,
    `appVersion: ${options.appVersion}`,
    `exportedAt: ${options.exportedAt.toISOString()}`,
    `checksum: sha256:${checksum}`,
    HEADER_FENCE,
    "",
    TITLE_LINE,
    "",
    ...NOTE_LINES,
    "",
    LESSONS_HEADING,
    "",
  ];
  for (const lessonId of sorted.completedLessons) {
    const title = (options.lessonTitle(lessonId) ?? UNKNOWN_LESSON).replace(/\s+/g, " ").trim();
    lines.push(`- ${lessonId}: ${title}`);
  }
  if (sorted.completedLessons.length > 0) lines.push("");
  lines.push(QUIZZES_HEADING, "");
  for (const result of sorted.quizResults) {
    lines.push(
      `### ${result.quizId}`,
      "",
      `- score: ${result.score}`,
      `- total: ${result.total}`,
      `- bestPercent: ${result.bestPercent}`,
      `- completedAt: ${result.completedAt}`,
    );
    for (const questionId of Object.keys(result.answers).sort()) {
      lines.push(`- answer ${questionId}: ${result.answers[questionId]}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

const two = (value: number): string => String(value).padStart(2, "0");

/** `outpost9-progress-YYYY-MM-DD.md`, with the date as the student's clock shows it. */
export function progressFileName(date: Date): string {
  return `outpost9-progress-${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}.md`;
}
