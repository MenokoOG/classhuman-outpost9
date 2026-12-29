/** A content file is malformed. Names the file and the field so the build log points at the fix. */
export class ContentError extends Error {
  override readonly name = "ContentError";

  constructor(
    readonly file: string,
    readonly field: string,
    detail: string,
  ) {
    super(`${file}: ${field}: ${detail}`);
  }
}

export type ContentKind = "module" | "lesson" | "quiz";

/** A lookup asked for an ID the course does not have. */
export class NotFoundError extends Error {
  override readonly name = "NotFoundError";

  constructor(
    readonly kind: ContentKind,
    readonly id: string,
  ) {
    super(`No ${kind} with id "${id}"`);
  }
}
