/**
 * A question prepared for the browser. The HTML fields are rendered at build
 * time from trusted course content, with raw HTML off.
 */
export interface OptionView {
  /** The option's ID: its index in the content file. */
  readonly index: number;
  readonly html: string;
}

export interface QuestionView {
  readonly id: string;
  readonly lessonId: string;
  readonly promptHtml: string;
  readonly codeHtml: string | null;
  /** Options in display order. */
  readonly options: readonly OptionView[];
  readonly correctIndex: number;
  readonly explanationHtml: string;
}
