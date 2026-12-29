/**
 * One on/off preference kept in browser storage under its own key. It is a
 * preference, so it stays out of progress and out of the progress file.
 * Where storage does not work the flag still holds for the visit.
 */
export interface StoredFlag {
  get(): boolean;
  set(on: boolean): void;
  subscribe(listener: () => void): () => void;
  /** Read storage again, for example after another tab wrote. */
  load(): void;
}

type FlagStorage = Pick<Storage, "getItem" | "setItem">;

export function createStoredFlag(key: string, getStorage: () => FlagStorage | null): StoredFlag {
  const listeners = new Set<() => void>();
  let value = false;
  const publish = (next: boolean): void => {
    if (next === value) return;
    value = next;
    for (const listener of listeners) listener();
  };
  return {
    get: () => value,
    set(on) {
      try {
        getStorage()?.setItem(key, on ? "on" : "off");
      } catch {
        // Storage is off or full. The progress store reports that state to the reader; the flag stays in memory.
      }
      publish(on);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load() {
      try {
        publish(getStorage()?.getItem(key) === "on");
      } catch {
        // Same as above: keep the value in memory.
      }
    },
  };
}
