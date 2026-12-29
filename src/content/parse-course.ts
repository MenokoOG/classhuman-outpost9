import { sectionList, sectionText, splitSections } from "./block-sections";
import { ContentError } from "./content-errors";
import { splitContentBlocks } from "./parse-content-body";
import { parseContentHeader } from "./parse-content-header";
import { parseDisplayBlocks } from "./parse-code-blocks";
import type { Course } from "./types";

export type CourseInfo = Omit<Course, "modules">;

const SECTIONS = ["Pitch", "How it works", "Set up once", "About the exams"] as const;
const SEMVER = /^\d+\.\d+\.\d+$/;

/**
 * Parse course.md: the course header and the home page text.
 *
 * @throws ContentError naming the file and the field.
 */
export function parseCourse(text: string, file: string): CourseInfo {
  const { values, body } = parseContentHeader(text, file, { required: ["kind", "id", "version", "title"] });
  if (values["kind"] !== "course") throw new ContentError(file, "kind", 'expected "course"');
  const version = values["version"] as string;
  if (!SEMVER.test(version)) throw new ContentError(file, "version", `expected a semver like 1.0.0, got "${version}"`);
  const sections = splitSections(splitContentBlocks(body, file), file, SECTIONS);
  return {
    id: values["id"] as string,
    version,
    title: values["title"] as string,
    pitch: sectionText(sections["Pitch"], file, "Pitch"),
    howItWorks: sectionList(sections["How it works"], file, "How it works"),
    setup: parseDisplayBlocks(sections["Set up once"], file),
    aboutExams: sectionText(sections["About the exams"], file, "About the exams"),
  };
}
