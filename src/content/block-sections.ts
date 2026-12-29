import { ContentError } from "./content-errors";
import type { ContentBlock } from "./parse-content-body";

/**
 * Group blocks under their level 2 headings. The headings must be exactly
 * `names`, in that order, with nothing before the first one.
 *
 * @throws ContentError naming the missing, extra or misplaced section.
 */
export function splitSections<Name extends string>(
  blocks: readonly ContentBlock[],
  file: string,
  names: readonly Name[],
): Record<Name, ContentBlock[]> {
  const sections = {} as Record<Name, ContentBlock[]>;
  let position = -1;
  for (const block of blocks) {
    if (block.type === "heading" && block.level === 2) {
      position += 1;
      const expected = names[position];
      if (block.text !== expected) {
        throw new ContentError(file, `line ${block.line}`, `expected section "${expected ?? "(none)"}", got "${block.text}"`);
      }
      sections[expected] = [];
      continue;
    }
    const name = names[position];
    if (name === undefined) {
      throw new ContentError(file, `line ${block.line}`, `content before the first section "${names[0] ?? ""}"`);
    }
    sections[name].push(block);
  }
  const missing = names[position + 1];
  if (missing !== undefined) throw new ContentError(file, missing, "section is missing");
  return sections;
}

/** The single text block of a section, as Markdown. */
export function sectionText(blocks: readonly ContentBlock[], file: string, section: string): string {
  const [only, ...rest] = blocks;
  if (!only || only.type !== "text" || rest.length > 0) {
    throw new ContentError(file, section, "expected paragraphs of text and nothing else");
  }
  return only.markdown;
}

/** The single list of a section. */
export function sectionList(blocks: readonly ContentBlock[], file: string, section: string): readonly string[] {
  const [only, ...rest] = blocks;
  if (!only || only.type !== "list" || rest.length > 0) {
    throw new ContentError(file, section, "expected one list and nothing else");
  }
  return only.items;
}
