import { examQuestions, type CourseIndex } from "@/progress/course-index";
import { findUnknownItems } from "@/progress/find-unknown-items";
import { PROGRESS_FORMAT_VERSION, type ProgressState } from "@/progress/progress-types";
import { validateProgressState } from "@/progress/validate-progress-state";
import { canonicalProgressJson } from "./canonical-json";
import { parseProgressHeader } from "./parse-progress-header";
import { parseProgressSections } from "./parse-progress-sections";
import { fileErrors, type ProgressFileError } from "./progress-file-errors";
import { MAX_FILE_BYTES, type Sha256 } from "./progress-file-format";

export interface ParseContext {
  readonly hash: Sha256;
  /** The course the file must belong to. */
  readonly course: CourseIndex;
}

export type ParseResult =
  | { readonly ok: true; readonly state: ProgressState; readonly exportedAt: string; readonly appVersion: string }
  | { readonly ok: false; readonly error: ProgressFileError };

/** True when an answer names an option number its question does not have. */
function hasOptionOutOfRange(state: ProgressState, course: CourseIndex): boolean {
  return state.quizResults.some((result) => {
    const questions = examQuestions(course, result.quizId);
    return Object.entries(result.answers).some(([id, option]) => option >= (questions?.get(id) ?? 0));
  });
}

/**
 * Read an uploaded progress file. The bytes are untrusted. Nothing is thrown
 * for a bad file: the result carries one error code and a message.
 *
 * Order of checks: size, text, header, format and version, course, sections,
 * shape, checksum, then IDs against the course.
 */
export async function parseProgressFile(bytes: Uint8Array, context: ParseContext): Promise<ParseResult> {
  const fail = (error: ProgressFileError): ParseResult => ({ ok: false, error });
  if (bytes.byteLength > MAX_FILE_BYTES) return fail(fileErrors.tooLarge());

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return fail(fileErrors.notText());
  }
  const lines = text.split(/\r?\n/);

  const head = parseProgressHeader(lines);
  if (!head.ok) return fail(head.error);
  const { header } = head;
  if (header.courseId !== context.course.id) return fail(fileErrors.wrongCourse(header.courseId, context.course.id));

  const body = parseProgressSections(lines, header.bodyStart);
  if (!body.ok) return fail(body.error);

  const checked = validateProgressState({
    formatVersion: PROGRESS_FORMAT_VERSION,
    courseId: header.courseId,
    courseVersion: header.courseVersion,
    completedLessons: body.completedLessons,
    quizResults: body.quizResults,
  });
  if (!checked.ok) return fail(fileErrors.badSection(null));

  if ((await context.hash(canonicalProgressJson(checked.state))) !== header.checksum) return fail(fileErrors.checksumMismatch());

  const unknown = findUnknownItems(checked.state, context.course);
  if (unknown.length > 0) return fail(fileErrors.unknownItems(unknown));
  if (hasOptionOutOfRange(checked.state, context.course)) return fail(fileErrors.badSection(null));

  return { ok: true, state: checked.state, exportedAt: header.exportedAt, appVersion: header.appVersion };
}
