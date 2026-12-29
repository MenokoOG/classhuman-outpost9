import { ContentError } from "./content-errors";

export interface FenceInfo {
  /** The first word: a language or a role such as "output". */
  readonly name: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly flags: ReadonlySet<string>;
}

const TOKEN = /\s*(?:([a-z]+)="([^"]*)"|([a-z]+))/y;

/**
 * Parse a code fence info string such as `python file="boot.py" new`.
 *
 * @throws ContentError when the string is empty or has anything but
 * a name, `key="value"` pairs and bare flags.
 */
export function parseFenceInfo(info: string, file: string, line: number): FenceInfo {
  const attributes: Record<string, string> = {};
  const flags = new Set<string>();
  let name = "";
  TOKEN.lastIndex = 0;
  let position = 0;
  while (position < info.length) {
    TOKEN.lastIndex = position;
    const match = TOKEN.exec(info);
    if (!match) throw new ContentError(file, `line ${line}`, `cannot read code fence info "${info}"`);
    position = TOKEN.lastIndex;
    if (match[1] !== undefined) {
      attributes[match[1]] = match[2] as string;
    } else if (name === "") {
      name = match[3] as string;
    } else {
      flags.add(match[3] as string);
    }
  }
  if (name === "") throw new ContentError(file, `line ${line}`, "a code fence needs a language");
  return { name, attributes, flags };
}
