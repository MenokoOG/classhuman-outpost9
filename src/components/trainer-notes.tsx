"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { createStoredFlag, type StoredFlag } from "@/lib/stored-flag";

/** The preference's own storage key. It is not part of progress. */
export const TRAINER_NOTES_KEY = "classhuman-outpost9:trainer-notes:v1";

interface TrainerNotes {
  readonly on: boolean;
  readonly toggle: () => void;
}

const TrainerNotesContext = createContext<TrainerNotes | null>(null);

/**
 * Holds the trainer notes switch for the whole site and remembers it in this
 * browser. Notes are off until the reader turns them on.
 */
export function TrainerNotesProvider({ children, flag }: { children: ReactNode; flag?: StoredFlag }) {
  const [stored] = useState(() => flag ?? createStoredFlag(TRAINER_NOTES_KEY, () => window.localStorage));
  const on = useSyncExternalStore(stored.subscribe, stored.get, () => false);

  useEffect(() => {
    stored.load();
    const onStorage = (event: StorageEvent): void => {
      if (event.key === TRAINER_NOTES_KEY || event.key === null) stored.load();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [stored]);

  const value = useMemo(() => ({ on, toggle: () => stored.set(!stored.get()) }), [on, stored]);
  return (
    <TrainerNotesContext.Provider value={value}>
      <div className={on ? "notes-on" : "notes-off"}>{children}</div>
    </TrainerNotesContext.Provider>
  );
}

export function TrainerNotesToggle() {
  const notes = useContext(TrainerNotesContext);
  if (!notes) throw new Error("TrainerNotesToggle must be inside TrainerNotesProvider");
  return (
    <button type="button" aria-pressed={notes.on} onClick={notes.toggle}>
      Trainer notes: {notes.on ? "on" : "off"}
    </button>
  );
}
