import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ContentError, NotFoundError } from "./content-errors";
import { parseCourse } from "./parse-course";
import { parseLesson } from "./parse-lesson";
import { parseModule } from "./parse-module";
import { parseQuiz } from "./parse-quiz";
import type { Course, Lesson, Module, Quiz } from "./types";
import { validateCourse } from "./validate-course";

/** Build time only. The static export bakes the result into the pages. */
const CONTENT_DIR = join(process.cwd(), "content");
const PUBLIC_DIR = join(process.cwd(), "public");

let cached: Course | undefined;

/**
 * Read, parse and validate every content file.
 *
 * @throws ContentError naming the file and field. A thrown error fails the build.
 */
export function loadCourse(contentDir: string = CONTENT_DIR, publicDir: string = PUBLIC_DIR): Course {
  const useCache = contentDir === CONTENT_DIR;
  if (useCache && cached) return cached;

  const info = parseCourse(read(contentDir, "course.md"), "course.md");
  const modulesDir = join(contentDir, "modules");
  const modules = list(modulesDir, "modules")
    .map((folder) => loadModule(contentDir, join("modules", folder)))
    .sort(byOrder);
  const course: Course = { ...info, modules };
  validateCourse(course);
  requireImages(course, publicDir);

  if (useCache) cached = course;
  return course;
}

function loadModule(contentDir: string, folder: string): Module {
  const info = parseModule(read(contentDir, join(folder, "module.md")), join(folder, "module.md"));
  const lessons = markdownFiles(contentDir, join(folder, "lessons"))
    .map((file) => parseLesson(read(contentDir, file), file, info.id))
    .sort(byOrder);
  const position = new Map(lessons.map((lesson, index) => [lesson.id, index]));
  const quizzes = markdownFiles(contentDir, join(folder, "quizzes"))
    .map((file) => parseQuiz(read(contentDir, file), file, info.id))
    .sort((a, b) => (position.get(a.lessonId) ?? 0) - (position.get(b.lessonId) ?? 0));
  return { ...info, lessons, quizzes };
}

function requireImages(course: Course, publicDir: string): void {
  for (const lesson of course.modules.flatMap((courseModule) => courseModule.lessons)) {
    for (const step of lesson.mission) {
      if (step.kind !== "image") continue;
      if (!step.src.startsWith("/") || step.src.includes("..") || !existsSync(join(publicDir, step.src))) {
        throw new ContentError(`lesson ${lesson.id}`, "image", `no file at public${step.src}`);
      }
    }
  }
}

function read(contentDir: string, file: string): string {
  try {
    return readFileSync(join(contentDir, file), "utf8");
  } catch (cause) {
    throw new ContentError(file, "file", `cannot be read (${cause instanceof Error ? cause.message : String(cause)})`);
  }
}

function list(directory: string, label: string): string[] {
  if (!existsSync(directory)) throw new ContentError(label, "folder", "does not exist");
  return readdirSync(directory).sort();
}

function markdownFiles(contentDir: string, folder: string): string[] {
  return list(join(contentDir, folder), folder)
    .filter((name) => name.endsWith(".md"))
    .map((name) => join(folder, name));
}

function byOrder(a: { order: number }, b: { order: number }): number {
  return a.order - b.order;
}

/** @throws NotFoundError when the course has no such module. */
export function getModule(id: string): Module {
  const found = loadCourse().modules.find((courseModule) => courseModule.id === id);
  if (!found) throw new NotFoundError("module", id);
  return found;
}

/** @throws NotFoundError when the module has no such lesson. */
export function getLesson(moduleId: string, id: string): Lesson {
  const found = getModule(moduleId).lessons.find((lesson) => lesson.id === id);
  if (!found) throw new NotFoundError("lesson", id);
  return found;
}

/** @throws NotFoundError when the module has no such quiz. */
export function getQuiz(moduleId: string, id: string): Quiz {
  const found = getModule(moduleId).quizzes.find((quiz) => quiz.id === id);
  if (!found) throw new NotFoundError("quiz", id);
  return found;
}
