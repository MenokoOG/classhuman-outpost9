import {
  emptyProgress,
  PROGRESS_STORAGE_KEY,
  sortProgress,
  type ProgressState,
  type QuizAttempt,
} from "./progress-types";
import { validateProgressState } from "./validate-progress-state";

/**
 * Keeps progress in memory and in browser storage under one versioned key.
 * Every read from storage is validated as untrusted input. A save that fails
 * is reported in the snapshot and the state stays in memory, so the student
 * can still export it.
 */

export type StorageFailure = "quota" | "disabled" | "unknown";

export interface ProgressSnapshot {
  readonly state: ProgressState;
  /** Why the state is not in storage. Null when it is, or when nothing was written yet. */
  readonly saveFailure: StorageFailure | null;
  /** True when storage held something that is not valid progress for this course. */
  readonly unreadable: boolean;
}

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export interface ProgressStoreOptions {
  readonly courseId: string;
  readonly courseVersion: string;
  /** Returns the storage area. May throw or return null where storage is turned off. */
  readonly getStorage: () => StorageLike | null;
  readonly now?: () => Date;
}

export interface ProgressStore {
  snapshot(): ProgressSnapshot;
  subscribe(listener: () => void): () => void;
  /** Read storage again. Called at start and when another tab writes. */
  load(): void;
  markLessonComplete(lessonId: string): void;
  unmarkLessonComplete(lessonId: string): void;
  recordQuizResult(attempt: QuizAttempt): void;
  /** Swap in a whole state, for example from an imported file. */
  replace(state: ProgressState): void;
  reset(): void;
}

function classify(error: unknown): StorageFailure {
  const name = error instanceof Error ? error.name : "";
  if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") return "quota";
  if (name === "SecurityError") return "disabled";
  return "unknown";
}

export function createProgressStore(options: ProgressStoreOptions): ProgressStore {
  const { courseId, courseVersion } = options;
  const now = options.now ?? (() => new Date());
  const listeners = new Set<() => void>();
  let current: ProgressSnapshot = { state: emptyProgress(courseId, courseVersion), saveFailure: null, unreadable: false };

  const publish = (next: ProgressSnapshot): void => {
    current = next;
    for (const listener of listeners) listener();
  };

  /** Run one storage call. Returns the failure, or null when it worked. */
  const withStorage = (action: (storage: StorageLike) => void): StorageFailure | null => {
    try {
      const storage = options.getStorage();
      if (!storage) return "disabled";
      action(storage);
      return null;
    } catch (error) {
      return classify(error);
    }
  };

  const save = (state: ProgressState): void => {
    const stamped = sortProgress({ ...state, courseId, courseVersion });
    const saveFailure = withStorage((storage) => storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(stamped)));
    publish({ state: stamped, saveFailure, unreadable: false });
  };

  const load = (): void => {
    let raw: string | null = null;
    const failure = withStorage((storage) => {
      raw = storage.getItem(PROGRESS_STORAGE_KEY);
    });
    // Storage cannot be read: keep what is in memory and say so.
    if (failure !== null) return publish({ ...current, saveFailure: failure });
    if (raw === null) return publish({ state: emptyProgress(courseId, courseVersion), saveFailure: null, unreadable: false });

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return publish({ state: emptyProgress(courseId, courseVersion), saveFailure: null, unreadable: true });
    }
    const checked = validateProgressState(parsed);
    if (!checked.ok || checked.state.courseId !== courseId) {
      return publish({ state: emptyProgress(courseId, courseVersion), saveFailure: null, unreadable: true });
    }
    publish({ state: checked.state, saveFailure: null, unreadable: false });
  };

  return {
    snapshot: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load,
    markLessonComplete(lessonId) {
      const { state } = current;
      if (state.completedLessons.includes(lessonId)) return;
      save({ ...state, completedLessons: [...state.completedLessons, lessonId] });
    },
    unmarkLessonComplete(lessonId) {
      const { state } = current;
      if (!state.completedLessons.includes(lessonId)) return;
      save({ ...state, completedLessons: state.completedLessons.filter((id) => id !== lessonId) });
    },
    recordQuizResult(attempt) {
      const { state } = current;
      if (attempt.total < 1) throw new RangeError("A quiz attempt needs at least one question");
      const previous = state.quizResults.find((result) => result.quizId === attempt.quizId);
      const percent = Math.round((100 * attempt.score) / attempt.total);
      const result = {
        quizId: attempt.quizId,
        score: attempt.score,
        total: attempt.total,
        bestPercent: Math.max(previous?.bestPercent ?? 0, percent),
        answers: { ...attempt.answers },
        completedAt: now().toISOString(),
      };
      save({ ...state, quizResults: [...state.quizResults.filter((other) => other.quizId !== attempt.quizId), result] });
    },
    replace: save,
    reset() {
      const saveFailure = withStorage((storage) => storage.removeItem(PROGRESS_STORAGE_KEY));
      publish({ state: emptyProgress(courseId, courseVersion), saveFailure, unreadable: false });
    },
  };
}
