import { ContentError } from "./content-errors";
import { splitContentBlocks, type ContentBlock } from "./parse-content-body";
import { parseContentHeader } from "./parse-content-header";
import { parseFenceInfo } from "./parse-fence-info";
import type { Question, Quiz } from "./types";

const CORRECT = "[x] ";
const WRONG = "[ ] ";

/**
 * Parse one quiz file. Each question is a level 2 heading holding its ID,
 * a prompt, an optional Python fence, a checklist of options with exactly
 * one `[x]`, and a `Why:` line.
 *
 * @throws ContentError naming the file and the question or line.
 */
export function parseQuiz(text: string, file: string, moduleId: string): Quiz {
  const { values, body } = parseContentHeader(text, file, { required: ["kind", "id", "lesson"] });
  if (values["kind"] !== "quiz") throw new ContentError(file, "kind", 'expected "quiz"');

  const questions: Question[] = [];
  let id: string | null = null;
  let parts: ContentBlock[] = [];
  const close = (): void => {
    if (id !== null) questions.push(buildQuestion(id, parts, file));
  };
  for (const block of splitContentBlocks(body, file)) {
    if (block.type === "heading" && block.level === 2) {
      close();
      id = block.text;
      parts = [];
    } else if (id === null) {
      throw new ContentError(file, `line ${block.line}`, "content before the first question heading");
    } else {
      parts.push(block);
    }
  }
  close();
  return { id: values["id"] as string, moduleId, lessonId: values["lesson"] as string, questions };
}

function buildQuestion(id: string, parts: readonly ContentBlock[], file: string): Question {
  const rest = [...parts];
  const prompt = rest.shift();
  if (!prompt || prompt.type !== "text") throw new ContentError(file, id, "a question starts with its prompt");

  let code: string | undefined;
  if (rest[0]?.type === "fence") {
    const fence = rest.shift() as Extract<ContentBlock, { type: "fence" }>;
    if (parseFenceInfo(fence.info, file, fence.line).name !== "python") {
      throw new ContentError(file, id, "question code must be a python fence");
    }
    code = fence.content;
  }

  const list = rest.shift();
  if (!list || list.type !== "list") throw new ContentError(file, id, "expected the list of options");
  const options: string[] = [];
  const correct: number[] = [];
  for (const item of list.items) {
    if (item.startsWith(CORRECT)) correct.push(options.length);
    else if (!item.startsWith(WRONG)) throw new ContentError(file, id, `an option must start with "${CORRECT}" or "${WRONG}"`);
    options.push(item.slice(CORRECT.length));
  }
  const [correctIndex, ...extra] = correct;
  if (correctIndex === undefined || extra.length > 0) {
    throw new ContentError(file, id, "exactly one option must be marked [x]");
  }

  const why = rest.shift();
  if (!why || why.type !== "field" || why.name !== "Why") throw new ContentError(file, id, 'expected a "Why:" line');
  const stray = rest[0];
  if (stray) throw new ContentError(file, id, `unexpected ${stray.type} after the Why line`);

  const question = { id, prompt: prompt.markdown, options, correctIndex, explanation: why.value };
  return code === undefined ? question : { ...question, code };
}
