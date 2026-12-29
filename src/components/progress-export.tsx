"use client";

import { useState } from "react";
import { downloadText } from "@/lib/download-text";
import { errorCode, logBoundaryError } from "@/lib/log-boundary-error";
import { allLessons } from "@/progress/course-index";
import { progressFileName, serializeProgress } from "@/progress-file/serialize-progress";
import { useCourseIndex, useProgressStore } from "./progress-provider";
import { NO_CRYPTO_MESSAGE, useSha256 } from "./use-sha256";

/** Writes the current progress to a Markdown file the reader keeps. Works from memory, so it works when storage does not. */
export function ProgressExport() {
  const store = useProgressStore();
  const { course, appVersion } = useCourseIndex();
  const hash = useSha256();
  const [message, setMessage] = useState("");

  const download = async (): Promise<void> => {
    if (!hash) return;
    const now = new Date();
    const titles = new Map(allLessons(course).map((lesson) => [lesson.id, lesson.title]));
    try {
      const text = await serializeProgress(store.snapshot().state, { appVersion, exportedAt: now, lessonTitle: (id) => titles.get(id), hash });
      downloadText(progressFileName(now), text, "text/markdown;charset=utf-8");
      setMessage(`Made ${progressFileName(now)}. Look in your downloads folder.`);
    } catch (error) {
      logBoundaryError("progress-file", `EXPORT_${errorCode(error)}`);
      setMessage("The progress file could not be made. Nothing was downloaded.");
    }
  };

  return (
    <>
      <p>
        <button type="button" disabled={!hash} onClick={() => void download()}>
          Download progress file
        </button>
      </p>
      {hash ? null : <p className="notice">{NO_CRYPTO_MESSAGE}</p>}
      <p role="status">{message}</p>
    </>
  );
}
