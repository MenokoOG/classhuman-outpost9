import { sectionList, sectionText, splitSections } from "./block-sections";
import { ContentError } from "./content-errors";
import { splitContentBlocks, type ContentBlock } from "./parse-content-body";
import { headerInteger, parseContentHeader } from "./parse-content-header";
import { parseDisplayBlocks } from "./parse-code-blocks";
import { parseMission } from "./parse-mission";
import type { Lesson, Point } from "./types";

const SECTIONS = ["The big idea", "Trainer notes", "What you need to know", "Mission", "Pro tips", "When it breaks"] as const;

/**
 * Parse one lesson file.
 *
 * @throws ContentError naming the file and the field or line.
 */
export function parseLesson(text: string, file: string, moduleId: string): Lesson {
  const { values, body } = parseContentHeader(text, file, {
    required: ["kind", "id", "title", "order", "section", "weight"],
  });
  if (values["kind"] !== "lesson") throw new ContentError(file, "kind", 'expected "lesson"');
  const sections = splitSections(splitContentBlocks(body, file), file, SECTIONS);
  return {
    id: values["id"] as string,
    moduleId,
    title: values["title"] as string,
    order: headerInteger(values, "order", file, 1),
    section: values["section"] as string,
    weight: values["weight"] as string,
    idea: sectionText(sections["The big idea"], file, "The big idea"),
    trainerNotes: sectionText(sections["Trainer notes"], file, "Trainer notes"),
    points: parsePoints(sections["What you need to know"], file),
    mission: parseMission(sections["Mission"], file),
    tips: sectionList(sections["Pro tips"], file, "Pro tips"),
    troubleshooting: sectionList(sections["When it breaks"], file, "When it breaks"),
  };
}

function parsePoints(blocks: readonly ContentBlock[], file: string): Point[] {
  const points: Point[] = [];
  let title: string | null = null;
  let objectives: string[] = [];
  let content: ContentBlock[] = [];

  const close = (): void => {
    if (title !== null) points.push({ title, objectives, blocks: parseDisplayBlocks(content, file) });
  };

  for (const block of blocks) {
    if (block.type === "heading") {
      close();
      title = block.text;
      objectives = [];
      content = [];
    } else if (title === null) {
      throw new ContentError(file, `line ${block.line}`, "content before the first point heading");
    } else if (block.type === "field" && block.name === "Objectives") {
      if (content.length > 0 || objectives.length > 0) {
        throw new ContentError(file, `line ${block.line}`, "Objectives must come once, right after the point heading");
      }
      objectives = block.value.split(",").map((id) => id.trim());
    } else {
      content.push(block);
    }
  }
  close();
  if (points.length === 0) throw new ContentError(file, "What you need to know", "no points");
  return points;
}
