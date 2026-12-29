import { ContentError } from "./content-errors";

export interface HeaderSpec {
  readonly required: readonly string[];
  readonly optional?: readonly string[];
}

export interface ParsedContentFile {
  readonly values: Readonly<Record<string, string>>;
  readonly body: string;
}

const FENCE = "---";
const PAIR = /^([A-Za-z][A-Za-z0-9]*): (.*)$/;

/**
 * Split a content file into its typed header and its body.
 *
 * The header sits between two lines of three hyphens at the top of the file,
 * one `key: value` pair per line. Unknown, duplicate, missing and empty keys
 * are errors.
 *
 * @throws ContentError naming the file and the key.
 */
export function parseContentHeader(text: string, file: string, spec: HeaderSpec): ParsedContentFile {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  if (lines[0] !== FENCE) {
    throw new ContentError(file, "header", `the first line must be "${FENCE}"`);
  }
  const end = lines.indexOf(FENCE, 1);
  if (end === -1) {
    throw new ContentError(file, "header", `no closing "${FENCE}" line`);
  }

  const allowed = new Set([...spec.required, ...(spec.optional ?? [])]);
  const values: Record<string, string> = {};
  for (const line of lines.slice(1, end)) {
    const match = PAIR.exec(line);
    if (!match) {
      throw new ContentError(file, "header", `expected "key: value", got "${line}"`);
    }
    const key = match[1] as string;
    const value = (match[2] as string).trim();
    if (!allowed.has(key)) throw new ContentError(file, key, "unknown key");
    if (key in values) throw new ContentError(file, key, "duplicate key");
    if (value === "") throw new ContentError(file, key, "empty value");
    values[key] = value;
  }
  for (const key of spec.required) {
    if (!(key in values)) throw new ContentError(file, key, "missing required key");
  }
  return { values, body: lines.slice(end + 1).join("\n") };
}

/** Read a header value as a whole number of at least `min`. */
export function headerInteger(values: Readonly<Record<string, string>>, key: string, file: string, min = 0): number {
  const raw = values[key];
  if (raw === undefined || !/^\d+$/.test(raw)) {
    throw new ContentError(file, key, `expected a whole number, got "${raw ?? ""}"`);
  }
  const value = Number(raw);
  if (value < min) throw new ContentError(file, key, `must be at least ${min}`);
  return value;
}
