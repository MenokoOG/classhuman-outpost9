"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { logBoundaryError } from "@/lib/log-boundary-error";
import { fileErrors, type ProgressFileError } from "@/progress-file/progress-file-errors";
import { MAX_FILE_BYTES } from "@/progress-file/progress-file-format";
import { parseProgressFile } from "@/progress-file/parse-progress";
import type { ProgressState } from "@/progress/progress-types";
import { useCourseIndex, useProgress, useProgressStore } from "./progress-provider";
import { NO_CRYPTO_MESSAGE, useSha256 } from "./use-sha256";

type Step =
  | { readonly kind: "idle" }
  | { readonly kind: "rejected"; readonly fileName: string; readonly error: ProgressFileError }
  | { readonly kind: "confirm"; readonly fileName: string; readonly state: ProgressState; readonly exportedAt: string }
  | { readonly kind: "done"; readonly saved: boolean };

const count = (number: number, one: string, many: string): string => `${number} ${number === 1 ? one : many}`;
const describe = (state: ProgressState): string =>
  `${count(state.completedLessons.length, "lesson", "lessons")} done and ${count(state.quizResults.length, "practice exam result", "practice exam results")}`;

/** The browser failed to hand over the bytes. Reported with the nearest code, NOT_TEXT. */
const UNREADABLE: ProgressFileError = { code: "NOT_TEXT", message: "The browser could not read this file. Choose it again." };

/**
 * Reads a progress file the reader picks. A bad file gets a message and
 * changes nothing. A good file is shown first, and replaces the progress in
 * this browser only after the reader confirms.
 */
export function ProgressImport() {
  const store = useProgressStore();
  const { course } = useCourseIndex();
  const current = useProgress().state;
  const hash = useSha256();
  const [step, setStepState] = useState<Step>({ kind: "idle" });
  const setStep = (next: Step): void => {
    if (next.kind === "rejected") logBoundaryError("progress-file", next.error.code);
    setStepState(next);
  };
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (step.kind !== "idle") panel.current?.focus();
  }, [step]);

  const choose = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file || !hash) return;
    const fileName = file.name;
    // The size is judged from the file entry, before any byte is read.
    if (file.size > MAX_FILE_BYTES) {
      setStep({ kind: "rejected", fileName, error: fileErrors.tooLarge() });
    } else {
      try {
        const result = await parseProgressFile(new Uint8Array(await file.arrayBuffer()), { hash, course });
        setStep(result.ok ? { kind: "confirm", fileName, state: result.state, exportedAt: result.exportedAt } : { kind: "rejected", fileName, error: result.error });
      } catch {
        setStep({ kind: "rejected", fileName, error: UNREADABLE });
      }
    }
    input.value = "";
  };

  const replace = (state: ProgressState): void => {
    store.replace(state);
    setStep({ kind: "done", saved: store.snapshot().saveFailure === null });
  };

  return (
    <>
      <p>
        <label className="file-pick">
          <span>Choose a progress file</span>
          <input type="file" accept=".md,text/markdown,text/plain" disabled={!hash} onChange={(event) => void choose(event)} />
        </label>
      </p>
      {hash ? null : <p className="notice">{NO_CRYPTO_MESSAGE}</p>}
      <div ref={panel} tabIndex={-1} className="import-panel">
        {step.kind === "rejected" ? (
          <div role="alert" className="notice">
            <p>
              <strong>{step.fileName} was not used.</strong> {step.error.message}
            </p>
            {step.error.items ? (
              <ul>
                {step.error.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
            <p>Your progress in this browser is unchanged.</p>
          </div>
        ) : null}
        {step.kind === "confirm" ? (
          <div role="group" aria-labelledby="import-confirm" className="confirm">
            <h3 id="import-confirm">Replace the progress in this browser?</h3>
            <p>
              {step.fileName} holds {describe(step.state)}. It was made on <time dateTime={step.exportedAt}>{step.exportedAt.slice(0, 10)}</time>.
            </p>
            <p>This browser holds {describe(current)}. Replacing removes that and puts the file&apos;s progress in its place.</p>
            <p className="button-row">
              <button type="button" onClick={() => replace(step.state)}>
                Replace my progress
              </button>
              <button type="button" className="quiet" onClick={() => setStep({ kind: "idle" })}>
                Cancel
              </button>
            </p>
          </div>
        ) : null}
        {step.kind === "done" ? (
          <p role="status" className={step.saved ? undefined : "notice"}>
            {step.saved
              ? "Progress restored from the file."
              : "The file's progress is loaded for this visit, but it could not be saved in this browser."}
          </p>
        ) : null}
      </div>
    </>
  );
}
