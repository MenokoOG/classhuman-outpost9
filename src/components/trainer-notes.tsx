"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface TrainerNotes {
  readonly on: boolean;
  readonly toggle: () => void;
}

const TrainerNotesContext = createContext<TrainerNotes | null>(null);

/** Holds the trainer notes switch for the whole site. Notes are off until the reader turns them on. */
export function TrainerNotesProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  const value = useMemo(() => ({ on, toggle: () => setOn((current) => !current) }), [on]);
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
