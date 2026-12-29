import { loadCourse } from "../src/content/load-course";

/** The course as the build sees it, so tests assert against the real content files. */
export const course = loadCourse();
export const lessons = course.modules.flatMap((courseModule) => courseModule.lessons);

/** The first paragraph of a text field, with inline code marks removed, as it shows on the page. */
export function firstParagraph(markdown: string): string {
  return (markdown.split("\n\n")[0] ?? "").replace(/`/g, "").replace(/\s+/g, " ").trim();
}
