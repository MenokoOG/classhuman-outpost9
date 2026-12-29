# 2. Progress file format

Date: 2026-12-29

## Status

Accepted

## Context

The course has no accounts and no server. A student's progress lives in their browser's localStorage. They need a way to back it up and to move it to another browser, and the app must refuse a file that is malformed, from another format version, or changed after export.

The file is also something a person may open. It should read as plain text.

## Decision

### What progress holds

```ts
interface ProgressState {
  formatVersion: 1;
  courseId: string;
  courseVersion: string;       // content version at the last write
  completedLessons: string[];  // lesson IDs, sorted
  quizResults: QuizResult[];   // sorted by quiz ID
}
interface QuizResult {
  quizId: string;              // "<moduleId>-exam"
  score: number;               // right answers in the latest attempt
  total: number;
  bestPercent: number;         // best whole percent of all attempts
  answers: Record<string, number>; // question ID to option ID
  completedAt: string;         // ISO 8601, UTC, milliseconds
}
```

Only practice exams are recorded. A lesson's "Check yourself" questions record nothing, as in the course this site mirrors. An option's ID is its position in the content file, so it does not change when the page shuffles the options.

The browser keeps this state as JSON under the key `classhuman-outpost9:progress:v1`. Every read is checked by `validateProgressState` as untrusted input, because other sites on the same `github.io` origin can write to that key.

### The file

Plain UTF-8 Markdown, named `outpost9-progress-YYYY-MM-DD.md`. The Markdown is the data. There is no hidden copy.

```markdown
---
format: outpost9-progress
formatVersion: 1
courseId: outpost9-python
courseVersion: 1.0.0
appVersion: 1.0.0
exportedAt: 2026-12-29T12:00:00.000Z
checksum: sha256:<64 lowercase hex characters>
---

# Outpost 9 progress

> Notes for people. The parser skips lines that start with "> " here.

## Completed lessons

- pcep-1: Wake the station

## Quiz results

### pcep-exam

- score: 27
- total: 31
- bestPercent: 87
- completedAt: 2026-12-29T11:58:03.120Z
- answer pcep-1-q1: 0
- answer pcep-1-q2: 3
```

Rules:

1. The header is seven `key: value` lines, in the order shown, between two `---` lines.
2. Blank lines are skipped. Every other line must be the next thing the format allows. An unknown heading is an error, so a file with a section this version does not define is rejected.
3. In a lesson line, the text after the colon is the lesson title. It is for people. The parser ignores it, and it is not part of the checksum.
4. A quiz result has its four fields in the order shown, then one `answer` line per answered question.
5. Numbers are whole, without leading zeros. Line endings may be LF or CRLF.

### The checksum

The checksum is SHA-256 over the canonical JSON of the parsed state: object keys sorted by code point, no whitespace, `completedLessons` sorted, `quizResults` sorted by quiz ID. It covers `formatVersion`, `courseId`, `courseVersion`, `completedLessons` and `quizResults`. It does not cover `appVersion`, `exportedAt`, lesson titles or the note lines.

The checksum detects damage and hand edits. It does not prove who wrote the file. There is no signature and no secret. Anyone can compute a valid checksum for any state, so a progress file is a self-report.

### Reading a file

`parseProgressFile(bytes, { hash, course })` returns the state or one error. It checks in this order: size, text encoding, header, format name and version, course, sections, shape and ranges, checksum, then IDs against the course.

| Code | Meaning |
|---|---|
| `TOO_LARGE` | Over 1 MB. Judged before the bytes are read. |
| `NOT_TEXT` | Not valid UTF-8. |
| `NO_HEADER` | The first line is not `---`, or the file ends inside the header. |
| `BAD_HEADER` | A key is missing, out of order or unknown, or a value has the wrong form. |
| `WRONG_FORMAT` | `format` is not `outpost9-progress`. |
| `UNSUPPORTED_VERSION` | `formatVersion` is not `1`. The message names both versions. |
| `WRONG_COURSE` | `courseId` is not this course. |
| `BAD_SECTION` | A line is not in the format, a section is missing, or a value is out of range. |
| `CHECKSUM_MISMATCH` | The data does not match the checksum. |
| `UNKNOWN_ITEMS` | The file names lesson, quiz or question IDs this course does not have. The error lists them. |

A rejected file changes nothing. A good file is shown to the student first, and replaces the browser's progress only after they confirm. Import replaces. It does not merge.

### Code shape

The codec is `src/progress-file/`. It makes no browser call. The hash function is passed in, and `src/lib/sha256.ts` supplies the Web Crypto one. Because Web Crypto is asynchronous, `serializeProgress` and `parseProgressFile` return promises. The parser is a hand-written line parser, so no Markdown library ships to the browser.

## Alternatives considered

- **A readable summary plus an embedded JSON block.** Easier to parse. Rejected because the summary and the data could disagree.
- **Parsing the file with markdown-it in the browser.** Rejected because it adds bundle weight and accepts far more syntax than the format allows.
- **Signing the file.** Out of scope. A static site has nowhere to keep a signing key.
- **Partial import of a file with unknown IDs.** Rejected for version 1. The file is refused and the unknown IDs are listed, so nothing is dropped without the student seeing it.

## Consequences

- A student can read, keep and move their progress with no account.
- The parser is strict. A file that an editor re-saved with other line endings still loads. A file with any other change does not.
- Quiz results cannot be used as proof of anything. They are self-reported.
- A change to the state shape needs `formatVersion: 2`, a new storage key, and a reader for version 1 files. In the browser this follows expand and contract: read the old key, write the new key, and remove the old key in a later release.
- Where Web Crypto is missing, such as a page opened over plain http, export and import are turned off and the page says why.
- Saved progress that names IDs the course no longer has is kept in the browser and a banner says so. A file exported from that state is refused on import with `UNKNOWN_ITEMS` until the IDs are removed.
