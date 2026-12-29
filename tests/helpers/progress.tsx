import { act, type ReactNode } from "react";
import { ProgressProvider } from "@/components/progress-provider";
import type { CourseIndex } from "@/progress/course-index";
import { createProgressStore, type ProgressStore } from "@/progress/progress-store";
import { COURSE, MemoryStorage } from "../fixtures/progress-samples";

export const NOW = new Date("2026-12-29T10:15:30.000Z");

/** A store over a MemoryStorage, for the fixture course unless another is given. */
export function makeStore(storage: MemoryStorage | null = new MemoryStorage(), course: CourseIndex = COURSE): ProgressStore {
  return createProgressStore({ courseId: course.id, courseVersion: course.version, getStorage: () => storage, now: () => NOW });
}

export function WithProgress({ children, store, course = COURSE }: { children: ReactNode; store?: ProgressStore; course?: CourseIndex }) {
  return (
    <ProgressProvider course={course} appVersion="0.1.0" store={store ?? makeStore(new MemoryStorage(), course)}>
      {children}
    </ProgressProvider>
  );
}

/** Let promises and effects finish, until the check stops throwing. Gives up after about a second. */
export async function waitFor(check: () => void): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      check();
      return;
    } catch (error) {
      lastError = error;
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
    }
  }
  throw lastError;
}
