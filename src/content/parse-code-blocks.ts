import { ContentError } from "./content-errors";
import type { ContentBlock } from "./parse-content-body";
import { parseFenceInfo } from "./parse-fence-info";
import type { Block, CodeBlock, CodeLanguage } from "./types";

const LANGUAGES: readonly string[] = ["python", "console", "text"];

export function isCodeLanguage(name: string): name is CodeLanguage {
  return LANGUAGES.includes(name);
}

/**
 * Turn text and code fences into display blocks. An `output` fence attaches
 * to the code fence right before it.
 *
 * @throws ContentError on any other block type, an unknown language or a stray output fence.
 */
export function parseDisplayBlocks(blocks: readonly ContentBlock[], file: string): Block[] {
  const result: Block[] = [];
  for (const block of blocks) {
    if (block.type === "text") {
      result.push({ kind: "text", markdown: block.markdown });
      continue;
    }
    if (block.type !== "fence") {
      throw new ContentError(file, `line ${block.line}`, `a ${block.type} is not allowed here`);
    }
    const info = parseFenceInfo(block.info, file, block.line);
    if (info.name === "output") {
      const previous = result.at(-1);
      if (!previous || previous.kind !== "code" || previous.output !== undefined) {
        throw new ContentError(file, `line ${block.line}`, "an output fence must follow a code fence");
      }
      result[result.length - 1] = { ...previous, output: block.content };
      continue;
    }
    if (!isCodeLanguage(info.name)) {
      throw new ContentError(file, `line ${block.line}`, `unknown code language "${info.name}"`);
    }
    const code: CodeBlock = { kind: "code", language: info.name, code: block.content };
    const label = info.attributes["label"];
    result.push(label === undefined ? code : { ...code, label });
  }
  return result;
}
