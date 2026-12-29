import { ContentError } from "./content-errors";

/**
 * The body of a content file is a strict subset of Markdown. This file splits
 * it into blocks. It knows nothing about lessons or quizzes.
 */
export type ContentBlock =
  | { readonly type: "heading"; readonly level: 2 | 3; readonly text: string; readonly line: number }
  | { readonly type: "fence"; readonly info: string; readonly content: string; readonly line: number }
  | { readonly type: "list"; readonly items: readonly string[]; readonly line: number }
  | { readonly type: "field"; readonly name: string; readonly value: string; readonly line: number }
  | { readonly type: "image"; readonly alt: string; readonly src: string; readonly line: number }
  | { readonly type: "text"; readonly markdown: string; readonly line: number };

const HEADING = /^(#{2,3}) (.+)$/;
const FENCE_OPEN = /^(`{3,})([^`]*)$/;
const FIELD = /^(Objectives|Why): (.+)$/;
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
const LIST_ITEM = "- ";

/**
 * @throws ContentError when a fence is never closed or a line uses Markdown
 * this subset does not allow (a level 1 or level 4 heading).
 */
export function splitContentBlocks(body: string, file: string): ContentBlock[] {
  const lines = body.split("\n");
  const blocks: ContentBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] as string;
    const at = index + 1;

    if (line.trim() === "") {
      index += 1;
      continue;
    }

    const fence = FENCE_OPEN.exec(line);
    if (fence) {
      const marker = fence[1] as string;
      const close = lines.indexOf(marker, index + 1);
      if (close === -1) throw new ContentError(file, `line ${at}`, "code fence is never closed");
      blocks.push({ type: "fence", info: (fence[2] as string).trim(), content: lines.slice(index + 1, close).join("\n"), line: at });
      index = close + 1;
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({ type: "heading", level: (heading[1] as string).length as 2 | 3, text: (heading[2] as string).trim(), line: at });
      index += 1;
      continue;
    }
    if (line.startsWith("#")) {
      throw new ContentError(file, `line ${at}`, "only level 2 and level 3 headings are allowed");
    }

    if (line.startsWith(LIST_ITEM)) {
      const items: string[] = [];
      while (index < lines.length && (lines[index] as string).startsWith(LIST_ITEM)) {
        items.push((lines[index] as string).slice(LIST_ITEM.length));
        index += 1;
      }
      blocks.push({ type: "list", items, line: at });
      continue;
    }

    const field = FIELD.exec(line);
    if (field) {
      blocks.push({ type: "field", name: field[1] as string, value: field[2] as string, line: at });
      index += 1;
      continue;
    }

    const image = IMAGE.exec(line);
    if (image) {
      blocks.push({ type: "image", alt: image[1] as string, src: image[2] as string, line: at });
      index += 1;
      continue;
    }

    index = readText(lines, index, blocks);
  }
  return blocks;
}

function startsOtherBlock(line: string): boolean {
  return FENCE_OPEN.test(line) || line.startsWith("#") || line.startsWith(LIST_ITEM) || FIELD.test(line) || IMAGE.test(line);
}

/** Read paragraphs until another kind of block starts. Returns the next line index. */
function readText(lines: readonly string[], start: number, blocks: ContentBlock[]): number {
  const paragraphs: string[] = [];
  let current: string[] = [];
  let index = start;
  while (index < lines.length) {
    const line = lines[index] as string;
    if (line.trim() === "") {
      if (current.length > 0) paragraphs.push(current.join("\n"));
      current = [];
    } else if (startsOtherBlock(line)) {
      break;
    } else {
      current.push(line);
    }
    index += 1;
  }
  if (current.length > 0) paragraphs.push(current.join("\n"));
  blocks.push({ type: "text", markdown: paragraphs.join("\n\n"), line: start + 1 });
  return index;
}
