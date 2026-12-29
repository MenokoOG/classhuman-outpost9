import { ISO_TIMESTAMP, SEMVER, SLUG } from "@/progress/validate-progress-state";
import { fileErrors, type ProgressFileError } from "./progress-file-errors";
import { CHECKSUM, FILE_FORMAT, FILE_FORMAT_VERSION, HEADER_FENCE, HEADER_KEYS, type HeaderKey } from "./progress-file-format";

export interface ProgressFileHeader {
  readonly courseId: string;
  readonly courseVersion: string;
  readonly appVersion: string;
  readonly exportedAt: string;
  /** 64 lowercase hex characters, without the `sha256:` prefix. */
  readonly checksum: string;
  /** Index of the first line after the closing fence. */
  readonly bodyStart: number;
}

export type HeaderResult =
  | { readonly ok: true; readonly header: ProgressFileHeader }
  | { readonly ok: false; readonly error: ProgressFileError };

const VALUE_RULES: Readonly<Record<HeaderKey, { readonly pattern: RegExp; readonly words: string }>> = {
  format: { pattern: /^.*$/, words: "the format name" },
  formatVersion: { pattern: /^.*$/, words: "the format version" },
  courseId: { pattern: SLUG, words: "the course ID" },
  courseVersion: { pattern: SEMVER, words: "the course version, like 1.2.3" },
  appVersion: { pattern: SEMVER, words: "the app version, like 1.2.3" },
  exportedAt: { pattern: ISO_TIMESTAMP, words: "the export time" },
  checksum: { pattern: CHECKSUM, words: "the checksum" },
};

/**
 * Read the header block: seven `key: value` lines in a fixed order between
 * two `---` lines. The format name and version are judged first, so a file
 * from another format version is named as such before anything else is read.
 */
export function parseProgressHeader(lines: readonly string[]): HeaderResult {
  const fail = (error: ProgressFileError): HeaderResult => ({ ok: false, error });
  if (lines[0] !== HEADER_FENCE) return fail(fileErrors.noHeader());

  const values = new Map<HeaderKey, string>();
  for (const [position, key] of HEADER_KEYS.entries()) {
    const lineNumber = position + 2;
    const line = lines[position + 1];
    if (line === undefined) return fail(fileErrors.noHeader());
    const { pattern, words } = VALUE_RULES[key];
    const prefix = `${key}: `;
    if (!line.startsWith(prefix)) return fail(fileErrors.badHeader(lineNumber, `"${key}", ${words}`));
    const value = line.slice(prefix.length);
    if (key === "format" && value !== FILE_FORMAT) return fail(fileErrors.wrongFormat(value));
    if (key === "formatVersion" && value !== FILE_FORMAT_VERSION) return fail(fileErrors.unsupportedVersion(value));
    if (!pattern.test(value)) return fail(fileErrors.badHeader(lineNumber, `"${key}", ${words}`));
    values.set(key, value);
  }
  const closing = HEADER_KEYS.length + 1;
  if (lines[closing] === undefined) return fail(fileErrors.noHeader());
  if (lines[closing] !== HEADER_FENCE) return fail(fileErrors.badHeader(closing + 1, `the closing "${HEADER_FENCE}" line`));

  const get = (key: HeaderKey): string => values.get(key) ?? "";
  return {
    ok: true,
    header: {
      courseId: get("courseId"),
      courseVersion: get("courseVersion"),
      appVersion: get("appVersion"),
      exportedAt: get("exportedAt"),
      checksum: get("checksum").slice("sha256:".length),
      bodyStart: closing + 1,
    },
  };
}
