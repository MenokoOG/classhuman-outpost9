import { FILE_FORMAT_VERSION } from "./progress-file-format";

/** Why a progress file was rejected. Each code has one student-facing message. */
export type ProgressFileErrorCode =
  | "TOO_LARGE"
  | "NOT_TEXT"
  | "NO_HEADER"
  | "BAD_HEADER"
  | "WRONG_FORMAT"
  | "UNSUPPORTED_VERSION"
  | "WRONG_COURSE"
  | "UNKNOWN_ITEMS"
  | "BAD_SECTION"
  | "CHECKSUM_MISMATCH";

export interface ProgressFileError {
  readonly code: ProgressFileErrorCode;
  /** Plain words for the student. Any text taken from the file is shortened and shown as text. */
  readonly message: string;
  /** UNKNOWN_ITEMS only: the IDs the course does not have. */
  readonly items?: readonly string[];
}

const PICK_AGAIN = "Choose the .md file this course gave you.";

/** Text from the file, made safe to show: one line, at most 40 characters. */
const quote = (text: string): string => {
  const flat = text.replace(/[\u0000-\u001f\u007f]/g, " ");
  return flat.length > 40 ? `${flat.slice(0, 40)}...` : flat;
};

export const fileErrors = {
  tooLarge: (): ProgressFileError => ({ code: "TOO_LARGE", message: `This file is larger than 1 MB, so it is not a progress file. ${PICK_AGAIN}` }),
  notText: (): ProgressFileError => ({ code: "NOT_TEXT", message: `This file is not text. ${PICK_AGAIN}` }),
  noHeader: (): ProgressFileError => ({ code: "NO_HEADER", message: `This file does not start with a progress header. ${PICK_AGAIN}` }),
  badHeader: (line: number, expected: string): ProgressFileError => ({
    code: "BAD_HEADER",
    message: `The header of this file is damaged. Line ${line} should hold ${expected}.`,
  }),
  wrongFormat: (found: string): ProgressFileError => ({
    code: "WRONG_FORMAT",
    message: `This file says its format is "${quote(found)}", so it is not a progress file. ${PICK_AGAIN}`,
  }),
  unsupportedVersion: (found: string): ProgressFileError => ({
    code: "UNSUPPORTED_VERSION",
    message: `This file uses progress format version ${quote(found)}. This course reads version ${FILE_FORMAT_VERSION} only.`,
  }),
  wrongCourse: (found: string, expected: string): ProgressFileError => ({
    code: "WRONG_COURSE",
    message: `This file is for the course "${quote(found)}". This course is "${expected}".`,
  }),
  unknownItems: (items: readonly string[]): ProgressFileError => ({
    code: "UNKNOWN_ITEMS",
    message: `This file names ${items.length === 1 ? "1 item" : `${items.length} items`} this course does not have. The course may have changed since the file was made.`,
    items,
  }),
  badSection: (line: number | null): ProgressFileError => ({
    code: "BAD_SECTION",
    message: line === null ? "A section of this file is missing or damaged." : `Line ${line} of this file is not in the progress format.`,
  }),
  checksumMismatch: (): ProgressFileError => ({
    code: "CHECKSUM_MISMATCH",
    message: "This file was changed or damaged after it was downloaded. Download a new one from the browser that holds your progress.",
  }),
};
