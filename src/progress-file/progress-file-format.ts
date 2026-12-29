/** The fixed words of progress file format version 1. ADR 0002 documents the format. */

/** Hashes text and returns 64 lowercase hex characters. Injected, so the codec makes no browser call. */
export type Sha256 = (text: string) => Promise<string>;

export const FILE_FORMAT = "outpost9-progress";
export const FILE_FORMAT_VERSION = "1";
export const MAX_FILE_BYTES = 1_048_576;

export const HEADER_FENCE = "---";
export const HEADER_KEYS = ["format", "formatVersion", "courseId", "courseVersion", "appVersion", "exportedAt", "checksum"] as const;
export type HeaderKey = (typeof HEADER_KEYS)[number];

export const CHECKSUM = /^sha256:[0-9a-f]{64}$/;

export const TITLE_LINE = "# Outpost 9 progress";
export const LESSONS_HEADING = "## Completed lessons";
export const QUIZZES_HEADING = "## Quiz results";
/** Lines for people, right under the title. The parser skips lines that start with "> ". */
export const NOTE_LINES = [
  "> Your progress in the Outpost 9 Python course.",
  "> To use it, open the Progress page of the course and choose this file.",
  "> A file that was edited by hand is rejected.",
];
/** The fields of one quiz result, in file order. */
export const RESULT_FIELDS = ["score", "total", "bestPercent", "completedAt"] as const;
