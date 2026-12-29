"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { logBoundaryError } from "@/lib/log-boundary-error";
import type { CourseIndex } from "@/progress/course-index";
import { createProgressStore, type ProgressSnapshot, type ProgressStore } from "@/progress/progress-store";
import { PROGRESS_STORAGE_KEY } from "@/progress/progress-types";

interface ProgressContextValue {
  readonly store: ProgressStore;
  readonly course: CourseIndex;
  readonly appVersion: string;
  /** What the server rendered: no progress. Used until the browser has read storage. */
  readonly initial: ProgressSnapshot;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

interface ProgressProviderProps {
  readonly course: CourseIndex;
  readonly appVersion: string;
  readonly children: ReactNode;
  /** Tests pass a store. The app makes one over localStorage. */
  readonly store?: ProgressStore;
}

/** Owns the one progress store of the page, reads storage after the first paint, and follows other tabs. */
export function ProgressProvider({ course, appVersion, children, store }: ProgressProviderProps) {
  const [value] = useState<ProgressContextValue>(() => {
    const made = store ?? createProgressStore({ courseId: course.id, courseVersion: course.version, getStorage: () => window.localStorage });
    return { store: made, course, appVersion, initial: made.snapshot() };
  });

  useEffect(() => {
    // Log a storage problem once each time it starts. The entry holds a code, never the progress itself.
    let last = "";
    const report = (): void => {
      const { saveFailure, unreadable } = value.store.snapshot();
      const code = saveFailure !== null ? `SAVE_${saveFailure.toUpperCase()}` : unreadable ? "READ_INVALID" : "";
      if (code !== "" && code !== last) logBoundaryError("progress", code);
      last = code;
    };
    const stopReporting = value.store.subscribe(report);
    value.store.load();
    const onStorage = (event: StorageEvent): void => {
      if (event.key === PROGRESS_STORAGE_KEY || event.key === null) value.store.load();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      stopReporting();
      window.removeEventListener("storage", onStorage);
    };
  }, [value]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

function useProgressContext(): ProgressContextValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("Progress components must be inside ProgressProvider");
  return value;
}

/** The store, to record changes. */
export const useProgressStore = (): ProgressStore => useProgressContext().store;

/** The course index and the app version. */
export function useCourseIndex(): { readonly course: CourseIndex; readonly appVersion: string } {
  const { course, appVersion } = useProgressContext();
  return { course, appVersion };
}

/** The current progress snapshot. Re-renders the caller when it changes. */
export function useProgress(): ProgressSnapshot {
  const { store, initial } = useProgressContext();
  return useSyncExternalStore(store.subscribe, store.snapshot, () => initial);
}
