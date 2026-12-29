import { webCryptoSha256 } from "@/lib/sha256";
import type { CourseIndex } from "@/progress/course-index";
import type { ProgressState } from "@/progress/progress-types";
import type { SerializeOptions } from "@/progress-file/serialize-progress";

const sha256 = webCryptoSha256();
if (!sha256) throw new Error("tests need Web Crypto");
export const hash = sha256;

/** A small course: module "m" with an exam and lessons a (2 questions) and b (1), module "n" with no exam. */
export const COURSE: CourseIndex = {
  id: "test-course",
  version: "1.0.0",
  modules: [
    {
      id: "m", title: "Module M", examId: "m-exam",
      lessons: [{ id: "m-a", title: "Lesson A", optionCounts: [4, 4] }, { id: "m-b", title: "Lesson  B:\twith odd spacing", optionCounts: [3] }],
    },
    { id: "n", title: "Module N", examId: null, lessons: [{ id: "n-a", title: "Lesson N", optionCounts: [4] }] },
  ],
};

export const EMPTY: ProgressState = { formatVersion: 1, courseId: "test-course", courseVersion: "1.0.0", completedLessons: [], quizResults: [] };

export const TYPICAL: ProgressState = {
  ...EMPTY,
  completedLessons: ["m-a", "n-a"],
  quizResults: [
    { quizId: "m-exam", score: 2, total: 3, bestPercent: 100, answers: { "m-a-q1": 0, "m-a-q2": 3, "m-b-q1": 2 }, completedAt: "2026-12-29T10:15:30.000Z" },
  ],
};

export const EXPORTED_AT = new Date("2026-12-29T12:00:00.000Z");

export const serializeOptions: SerializeOptions = {
  appVersion: "0.1.0",
  exportedAt: EXPORTED_AT,
  lessonTitle: (id) => COURSE.modules.flatMap((courseModule) => courseModule.lessons).find((lesson) => lesson.id === id)?.title,
  hash,
};

export const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

/** A Storage stand-in backed by a Map. Set `failWith` to make every call throw. */
export class MemoryStorage {
  readonly items = new Map<string, string>();
  failWith: Error | null = null;
  private guard(): void {
    if (this.failWith) throw this.failWith;
  }
  getItem(key: string): string | null {
    this.guard();
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.guard();
    this.items.set(key, value);
  }
  removeItem(key: string): void {
    this.guard();
    this.items.delete(key);
  }
}

export function namedError(name: string): Error {
  const error = new Error(name);
  error.name = name;
  return error;
}
