import { beforeAll, describe, expect, it } from "vitest";
import { canonicalProgressJson } from "@/progress-file/canonical-json";
import { parseProgressFile } from "@/progress-file/parse-progress";
import { MAX_FILE_BYTES } from "@/progress-file/progress-file-format";
import { serializeProgress } from "@/progress-file/serialize-progress";
import type { ProgressState } from "@/progress/progress-types";
import { bytes, COURSE, EMPTY, hash, serializeOptions, TYPICAL } from "../../fixtures/progress-samples";

let good = "";
beforeAll(async () => {
  good = await serializeProgress(TYPICAL, serializeOptions);
});

const parse = (input: string | Uint8Array) => parseProgressFile(typeof input === "string" ? bytes(input) : input, { hash, course: COURSE });
const errorOf = async (input: string | Uint8Array) => {
  const result = await parse(input);
  if (result.ok) throw new Error("expected the file to be rejected");
  return result.error;
};
const codeOf = async (input: string | Uint8Array) => (await errorOf(input)).code;
/** A file whose checksum is right for its state, so later checks are reached. */
const fileFor = (state: ProgressState) => serializeProgress(state, serializeOptions);
const result = TYPICAL.quizResults[0];
if (!result) throw new Error("fixture has no result");

describe("progress file errors (AT-1.6)", () => {
  it("TOO_LARGE: over 1 MB, judged before the bytes are read as text", async () => {
    const error = await errorOf(new Uint8Array(MAX_FILE_BYTES + 1).fill(0xff));
    expect(error.code).toBe("TOO_LARGE");
    expect(error.message).toContain("larger than 1 MB");
    expect((await parse(new Uint8Array(MAX_FILE_BYTES).fill(0x20))).ok).toBe(false);
    expect(await codeOf(new Uint8Array(MAX_FILE_BYTES).fill(0x20))).toBe("NO_HEADER");
  });

  it("NOT_TEXT: bytes that are not UTF-8", async () => {
    const error = await errorOf(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0xfe]));
    expect(error.code).toBe("NOT_TEXT");
    expect(error.message).toBe("This file is not text. Choose the .md file this course gave you.");
  });

  it("NO_HEADER: no opening line, an empty file, or a file cut off inside the header", async () => {
    expect(await codeOf("# Outpost 9 progress\n")).toBe("NO_HEADER");
    expect(await codeOf("")).toBe("NO_HEADER");
    expect(await codeOf("---")).toBe("NO_HEADER");
    expect(await codeOf(good.slice(0, good.indexOf("\ncourseVersion")))).toBe("NO_HEADER");
    expect(await codeOf(good.slice(0, good.indexOf("\n---", 4)))).toBe("NO_HEADER");
  });

  it("BAD_HEADER: a file cut off at a line end inside the header", async () => {
    expect(await codeOf(good.slice(0, good.indexOf("courseVersion")))).toBe("BAD_HEADER");
    expect(await codeOf(good.slice(0, good.indexOf("---", 4)))).toBe("BAD_HEADER");
  });

  it("BAD_HEADER: a key out of order, unknown, missing or with a bad value", async () => {
    const swapped = good.replace("courseId: test-course\ncourseVersion: 1.0.0", "courseVersion: 1.0.0\ncourseId: test-course");
    expect((await errorOf(swapped)).message).toBe('The header of this file is damaged. Line 4 should hold "courseId", the course ID.');
    expect(await codeOf(good.replace("appVersion: 0.1.0", "author: someone"))).toBe("BAD_HEADER");
    expect(await codeOf(good.replace("appVersion: 0.1.0\n", ""))).toBe("BAD_HEADER");
    expect(await codeOf(good.replace("courseVersion: 1.0.0", "courseVersion: latest"))).toBe("BAD_HEADER");
    expect(await codeOf(good.replace("exportedAt: 2026-12-29T12:00:00.000Z", "exportedAt: today"))).toBe("BAD_HEADER");
    expect(await codeOf(good.replace(/checksum: sha256:[0-9a-f]{4}/, "checksum: sha256:XXXX"))).toBe("BAD_HEADER");
    expect(await codeOf(good.replace("format: outpost9-progress", "kind: outpost9-progress"))).toBe("BAD_HEADER");
    expect((await errorOf(good.replace("---\n\n# Outpost", "extra: 1\n---\n\n# Outpost"))).message).toContain('Line 9 should hold the closing "---" line');
  });

  it("WRONG_FORMAT: the format name is something else", async () => {
    const error = await errorOf(good.replace("format: outpost9-progress", "format: someone-elses-notes"));
    expect(error.code).toBe("WRONG_FORMAT");
    expect(error.message).toContain('"someone-elses-notes"');
  });

  it("UNSUPPORTED_VERSION: names the version found and the version supported, before reading further", async () => {
    const newer = good.replace("formatVersion: 1", "formatVersion: 2").replace("courseId: test-course", "futureKey: x");
    const error = await errorOf(newer);
    expect(error.code).toBe("UNSUPPORTED_VERSION");
    expect(error.message).toBe("This file uses progress format version 2. This course reads version 1 only.");
    expect(await codeOf(good.replace("formatVersion: 1", "formatVersion: 0"))).toBe("UNSUPPORTED_VERSION");
  });

  it("shortens and flattens text from the file before showing it", async () => {
    const error = await errorOf(good.replace("formatVersion: 1", `formatVersion: ${"9".repeat(60)}\u0007`));
    expect(error.message).toBe(`This file uses progress format version ${"9".repeat(40)}.... This course reads version 1 only.`);
  });

  it("WRONG_COURSE: a file from another course", async () => {
    const error = await errorOf(await fileFor({ ...TYPICAL, courseId: "other-course" }));
    expect(error.code).toBe("WRONG_COURSE");
    expect(error.message).toBe('This file is for the course "other-course". This course is "test-course".');
  });

  it("UNKNOWN_ITEMS: lists the IDs this course does not have", async () => {
    const state: ProgressState = { ...TYPICAL, completedLessons: ["m-a", "old-1"], quizResults: [{ ...result, answers: { "m-a-q7": 1 } }, { ...result, quizId: "n-exam", answers: {} }] };
    const error = await errorOf(await fileFor(state));
    expect(error.code).toBe("UNKNOWN_ITEMS");
    expect(error.items).toEqual(["m-a-q7", "n-exam", "old-1"]);
    expect(error.message).toContain("names 3 items this course does not have");
    expect((await errorOf(await fileFor({ ...EMPTY, completedLessons: ["old-1"] }))).message).toContain("names 1 item this course");
  });

  it("BAD_SECTION: a missing, misplaced or malformed line, with its line number", async () => {
    expect((await errorOf(good.replace("- score: 2", "- score: two"))).message).toBe("Line 26 of this file is not in the progress format.");
    expect(await codeOf(good.replace("# Outpost 9 progress", "# My notes"))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("## Completed lessons", "## Lessons"))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("- m-a: Lesson A", "* m-a: Lesson A"))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("- m-a: Lesson A", "- M_A: Lesson A"))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("- total: 3\n", ""))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("- score: 2\n- total: 3", "- total: 3\n- score: 2"))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("- score: 2", "- score: 02"))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("- completedAt: 2026-12-29T10:15:30.000Z", "- completedAt: last week"))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("- answer m-a-q1: 0", "- answer m-a-q1: zero"))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("- answer m-a-q2: 3", "- answer m-a-q1: 3"))).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("### m-exam\n", ""))).toBe("BAD_SECTION");
    expect(await codeOf(`${good}Thanks for reading.\n`)).toBe("BAD_SECTION");
    expect(await codeOf(good.replace("## Completed lessons", "> a note in the wrong place\n\n## Completed lessons").replace("- m-a: Lesson A", "> late note"))).toBe("BAD_SECTION");
  });

  it("BAD_SECTION: a file cut off inside the body", async () => {
    expect((await errorOf(good.slice(0, good.indexOf("## Quiz results")))).message).toBe("A section of this file is missing or damaged.");
    expect(await codeOf(good.slice(0, good.indexOf("- bestPercent")))).toBe("BAD_SECTION");
    expect(await codeOf(good.slice(0, good.indexOf("\n# Outpost")))).toBe("BAD_SECTION");
    expect(await codeOf(`${good}### m-exam\n\n- score: 1\n`)).toBe("BAD_SECTION");
  });

  it("BAD_SECTION: values the shape rules refuse, even with a matching checksum", async () => {
    const forged = async (change: Partial<typeof result>, find: string, put: string) => {
      const state = { ...TYPICAL, quizResults: [{ ...result, ...change }] };
      const checksum = await hash(canonicalProgressJson(state));
      return good.replace(find, put).replace(/sha256:[0-9a-f]{64}/, `sha256:${checksum}`);
    };
    expect(await codeOf(await forged({ score: 9 }, "- score: 2", "- score: 9"))).toBe("BAD_SECTION");
    expect(await codeOf(await forged({ bestPercent: 500 }, "- bestPercent: 100", "- bestPercent: 500"))).toBe("BAD_SECTION");
    expect(await codeOf(await fileFor({ ...TYPICAL, completedLessons: ["m-a", "m-a"] }))).toBe("BAD_SECTION");
    expect(await codeOf(await fileFor({ ...TYPICAL, quizResults: [{ ...result, answers: { "m-b-q1": 3 } }] }))).toBe("BAD_SECTION");
  });

  it('BAD_SECTION: a file with a "Lab code" section (plan edge case 16)', async () => {
    const withLab = `${good}## Lab code\n\n### lab-1\n\n- status: complete\n\n\`\`\`python\nprint(1)\n\`\`\`\n`;
    const error = await errorOf(withLab);
    expect(error.code).toBe("BAD_SECTION");
    expect(error.message).toBe("Line 33 of this file is not in the progress format.");
  });

  it("CHECKSUM_MISMATCH: one changed character in the data (edge case 3)", async () => {
    const error = await errorOf(good.replace("- score: 2", "- score: 3"));
    expect(error.code).toBe("CHECKSUM_MISMATCH");
    expect(error.message).toContain("changed or damaged after it was downloaded");
    expect(await codeOf(good.replace("- answer m-a-q2: 3", "- answer m-a-q2: 1"))).toBe("CHECKSUM_MISMATCH");
    expect(await codeOf(good.replace("- n-a: Lesson N\n", ""))).toBe("CHECKSUM_MISMATCH");
    expect(await codeOf(good.replace("courseVersion: 1.0.0", "courseVersion: 1.0.1"))).toBe("CHECKSUM_MISMATCH");
    const flipped = good.replace(/sha256:([0-9a-f])/, (_match, first: string) => `sha256:${first === "0" ? "1" : "0"}`);
    expect(await codeOf(flipped)).toBe("CHECKSUM_MISMATCH");
  });

  it("accepts a file from an older course version when every ID is still known", async () => {
    const older = await parse(await fileFor({ ...TYPICAL, courseVersion: "0.9.0" }));
    expect(older.ok && older.state.courseVersion).toBe("0.9.0");
  });
});
