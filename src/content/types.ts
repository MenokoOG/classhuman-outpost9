/**
 * Typed course data. Text fields hold the content's restricted Markdown:
 * paragraphs separated by a blank line, and `inline code` in backticks.
 */

export type CodeLanguage = "python" | "console" | "text";

/** A run of paragraphs. */
export interface TextBlock {
  readonly kind: "text";
  readonly markdown: string;
}

/** A code sample, with the output it prints when there is one. */
export interface CodeBlock {
  readonly kind: "code";
  readonly language: CodeLanguage;
  /** Header label override. Only the home page setup blocks use it. */
  readonly label?: string;
  readonly code: string;
  readonly output?: string;
}

export type Block = TextBlock | CodeBlock;

export interface Point {
  readonly title: string;
  /** Exam objective IDs. Empty for a module with no exam. */
  readonly objectives: readonly string[];
  readonly blocks: readonly Block[];
}

export interface MissionFile {
  readonly kind: "file";
  readonly file: string;
  /** False when the step replaces a file from an earlier lesson. */
  readonly isNew: boolean;
  readonly language: CodeLanguage;
  readonly code: string;
}

export interface MissionRun {
  readonly kind: "run";
  readonly command: string;
  /** Lines the student types while the program runs. */
  readonly stdin?: string;
  readonly output: string;
}

export interface MissionImage {
  readonly kind: "image";
  readonly alt: string;
  /** Path under public/, starting with a slash. */
  readonly src: string;
}

export type MissionStep = MissionFile | MissionRun | MissionImage;

export interface Lesson {
  readonly id: string;
  readonly moduleId: string;
  readonly title: string;
  readonly order: number;
  /** The exam section this lesson covers. */
  readonly section: string;
  /** Share of the exam, as the source writes it, for example "17%". */
  readonly weight: string;
  readonly idea: string;
  readonly trainerNotes: string;
  readonly points: readonly Point[];
  readonly mission: readonly MissionStep[];
  readonly tips: readonly string[];
  readonly troubleshooting: readonly string[];
}

export interface Question {
  readonly id: string;
  readonly prompt: string;
  readonly code?: string;
  /** Options in source order. An option's ID is its index here. */
  readonly options: readonly string[];
  readonly correctIndex: number;
  readonly explanation: string;
}

/** The "Check yourself" questions of one lesson. */
export interface Quiz {
  readonly id: string;
  readonly moduleId: string;
  readonly lessonId: string;
  readonly questions: readonly Question[];
}

export interface Exam {
  readonly code: string;
  /** Question count of the real exam. */
  readonly questionCount: number;
  /** Time limit of the real exam. Null when the source gives none. */
  readonly minutes: number | null;
  readonly passPercent: number;
}

export interface Module {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly order: number;
  /** Null for a module with no exam. */
  readonly exam: Exam | null;
  readonly blurb: string;
  readonly lessons: readonly Lesson[];
  readonly quizzes: readonly Quiz[];
}

export interface Course {
  readonly id: string;
  /** Semver of the content. */
  readonly version: string;
  readonly title: string;
  readonly pitch: string;
  readonly howItWorks: readonly string[];
  readonly setup: readonly Block[];
  readonly aboutExams: string;
  readonly modules: readonly Module[];
}
