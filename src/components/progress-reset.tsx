"use client";

import { useState } from "react";
import { isEmptyProgress } from "@/progress/progress-types";
import { useProgress, useProgressStore } from "./progress-provider";

const count = (number: number, one: string, many: string): string => `${number} ${number === 1 ? one : many}`;

/** Clears the progress in this browser, after a confirm step. */
export function ProgressReset() {
  const store = useProgressStore();
  const { state } = useProgress();
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState("");

  if (asking) {
    return (
      <div role="group" aria-labelledby="reset-confirm" className="confirm">
        <h3 id="reset-confirm">Remove all progress from this browser?</h3>
        <p>
          That is {count(state.completedLessons.length, "lesson", "lessons")} done and{" "}
          {count(state.quizResults.length, "practice exam result", "practice exam results")}. Download a progress file first if you want to keep
          them.
        </p>
        <p className="button-row">
          <button
            type="button"
            onClick={() => {
              store.reset();
              setAsking(false);
              setMessage("Progress removed from this browser.");
            }}
          >
            Remove my progress
          </button>
          <button type="button" className="quiet" onClick={() => setAsking(false)}>
            Cancel
          </button>
        </p>
      </div>
    );
  }
  return (
    <>
      <p>
        <button
          type="button"
          disabled={isEmptyProgress(state)}
          onClick={() => {
            setMessage("");
            setAsking(true);
          }}
        >
          Reset progress
        </button>
      </p>
      <p role="status">{message}</p>
    </>
  );
}
