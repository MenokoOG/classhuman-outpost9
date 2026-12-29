import { sectionText } from "./block-sections";
import { ContentError } from "./content-errors";
import { splitContentBlocks } from "./parse-content-body";
import { headerInteger, parseContentHeader } from "./parse-content-header";
import type { Exam, Module } from "./types";

export type ModuleInfo = Omit<Module, "lessons" | "quizzes">;

const EXAM_KEYS = ["examCode", "examQuestions", "examPassPercent"] as const;

/**
 * Parse a module.md file: the header and a one-paragraph blurb.
 *
 * @throws ContentError naming the file and the field.
 */
export function parseModule(text: string, file: string): ModuleInfo {
  const { values, body } = parseContentHeader(text, file, {
    required: ["kind", "id", "title", "subtitle", "order"],
    optional: [...EXAM_KEYS, "examMinutes"],
  });
  if (values["kind"] !== "module") throw new ContentError(file, "kind", 'expected "module"');
  return {
    id: values["id"] as string,
    title: values["title"] as string,
    subtitle: values["subtitle"] as string,
    order: headerInteger(values, "order", file, 1),
    exam: parseExam(values, file),
    blurb: sectionText(splitContentBlocks(body, file), file, "blurb"),
  };
}

function parseExam(values: Readonly<Record<string, string>>, file: string): Exam | null {
  const present = EXAM_KEYS.filter((key) => key in values);
  if (present.length === 0) {
    if ("examMinutes" in values) throw new ContentError(file, "examMinutes", "set without examCode");
    return null;
  }
  const missing = EXAM_KEYS.find((key) => !(key in values));
  if (missing) throw new ContentError(file, missing, "missing: an exam needs its code, question count and pass mark");
  const passPercent = headerInteger(values, "examPassPercent", file, 1);
  if (passPercent > 100) throw new ContentError(file, "examPassPercent", "must be at most 100");
  return {
    code: values["examCode"] as string,
    questionCount: headerInteger(values, "examQuestions", file, 1),
    minutes: "examMinutes" in values ? headerInteger(values, "examMinutes", file, 1) : null,
    passPercent,
  };
}
