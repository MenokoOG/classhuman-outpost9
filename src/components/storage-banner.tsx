"use client";

import Link from "next/link";
import { progressPath } from "@/lib/routes";
import { findUnknownItems } from "@/progress/find-unknown-items";
import type { StorageFailure } from "@/progress/progress-store";
import { useCourseIndex, useProgress } from "./progress-provider";

const SAVE_FAILURE: Readonly<Record<StorageFailure, string>> = {
  quota: "This browser's storage is full, so your progress cannot be saved here.",
  disabled: "Storage is turned off in this browser, so your progress cannot be saved here.",
  unknown: "Your progress could not be saved in this browser.",
};

/**
 * Says so when progress is not safely in storage: a save failed, the saved
 * data could not be read, or it names items the course no longer has.
 * The live region is always present, so a new message is announced.
 */
export function StorageBanner() {
  const { state, saveFailure, unreadable } = useProgress();
  const { course } = useCourseIndex();
  const unknown = findUnknownItems(state, course).length;

  return (
    <div role="status" className="storage-banner">
      {saveFailure === null ? null : (
        <p>
          {SAVE_FAILURE[saveFailure]} It lasts until you close this tab. <Link href={progressPath()}>Download a progress file</Link> to keep it.
        </p>
      )}
      {unreadable ? <p>The progress saved in this browser could not be read, so the course started fresh. Your next change replaces it.</p> : null}
      {unknown === 0 ? null : (
        <p>
          Your saved progress names {unknown === 1 ? "1 item" : `${unknown} items`} this course no longer has. Nothing was removed, and you can
          still <Link href={progressPath()}>download it</Link>.
        </p>
      )}
    </div>
  );
}
