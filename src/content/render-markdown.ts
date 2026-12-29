import hljs from "highlight.js/lib/core";
import python from "highlight.js/lib/languages/python";
import MarkdownIt from "markdown-it";
import type { CodeLanguage } from "./types";

/**
 * Build time only. Course text uses a strict subset of Markdown: paragraphs
 * and `inline code`. Every other rule is off, and raw HTML is off, so text
 * can never inject markup.
 */
const markdown = new MarkdownIt("zero", { html: false }).enable("backticks");

hljs.registerLanguage("python", python);

/** Render paragraphs of course text to HTML. */
export function renderText(source: string): string {
  return markdown.render(source).trim();
}

/** Render one line of course text to HTML, with no wrapping paragraph. */
export function renderInline(source: string): string {
  return markdown.renderInline(source);
}

/** Render code to escaped HTML. Python gets highlight.js token spans. */
export function renderCode(code: string, language: CodeLanguage): string {
  if (language === "python") return hljs.highlight(code, { language: "python" }).value;
  return markdown.utils.escapeHtml(code);
}
