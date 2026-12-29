import { ContentError } from "./content-errors";
import type { ContentBlock } from "./parse-content-body";
import { isCodeLanguage } from "./parse-code-blocks";
import { parseFenceInfo } from "./parse-fence-info";
import type { MissionStep } from "./types";

/**
 * Parse the "Mission" section: file fences, run fences (with an optional
 * `stdin` fence and a required `output` fence after them) and images.
 *
 * @throws ContentError naming the line that breaks the pattern.
 */
export function parseMission(blocks: readonly ContentBlock[], file: string): MissionStep[] {
  const steps: MissionStep[] = [];
  let index = 0;
  while (index < blocks.length) {
    const block = blocks[index] as ContentBlock;
    index += 1;
    if (block.type === "image") {
      steps.push({ kind: "image", alt: block.alt, src: block.src });
      continue;
    }
    if (block.type !== "fence") {
      throw new ContentError(file, `line ${block.line}`, `a ${block.type} is not allowed in the mission`);
    }
    const info = parseFenceInfo(block.info, file, block.line);
    const fileName = info.attributes["file"];
    if (fileName !== undefined) {
      const isNew = info.flags.has("new");
      if (isNew === info.flags.has("replace")) {
        throw new ContentError(file, `line ${block.line}`, 'a file step needs exactly one of "new" or "replace"');
      }
      if (!isCodeLanguage(info.name)) {
        throw new ContentError(file, `line ${block.line}`, `unknown code language "${info.name}"`);
      }
      steps.push({ kind: "file", file: fileName, isNew, language: info.name, code: block.content });
      continue;
    }
    if (info.name !== "console" || !info.flags.has("run")) {
      throw new ContentError(file, `line ${block.line}`, 'expected a file step or a "console run" step');
    }
    const stdin = fenceNamed(blocks[index], "stdin", file);
    if (stdin !== undefined) index += 1;
    const output = fenceNamed(blocks[index], "output", file);
    if (output === undefined) {
      throw new ContentError(file, `line ${block.line}`, "a run step needs an output fence");
    }
    index += 1;
    steps.push(stdin === undefined ? { kind: "run", command: block.content, output } : { kind: "run", command: block.content, stdin, output });
  }
  return steps;
}

function fenceNamed(block: ContentBlock | undefined, name: string, file: string): string | undefined {
  if (!block || block.type !== "fence") return undefined;
  return parseFenceInfo(block.info, file, block.line).name === name ? block.content : undefined;
}
