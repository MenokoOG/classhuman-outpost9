import { describe, expect, it } from "vitest";
import { ContentError } from "@/content/content-errors";
import { headerInteger, parseContentHeader } from "@/content/parse-content-header";

const spec = { required: ["kind", "id"], optional: ["order"] };

describe("parseContentHeader", () => {
  it("reads the pairs and returns the body", () => {
    const parsed = parseContentHeader("---\nkind: lesson\nid: a-1\norder: 2\n---\n\nBody: text\n", "f.md", spec);
    expect(parsed.values).toEqual({ kind: "lesson", id: "a-1", order: "2" });
    expect(parsed.body).toBe("\nBody: text\n");
  });

  it("keeps colons inside a value", () => {
    const parsed = parseContentHeader("---\nkind: Capstone: an AI agent\nid: x\n---\n", "f.md", spec);
    expect(parsed.values["kind"]).toBe("Capstone: an AI agent");
  });

  it("accepts Windows line endings", () => {
    expect(parseContentHeader("---\r\nkind: a\r\nid: b\r\n---\r\n", "f.md", spec).values).toEqual({ kind: "a", id: "b" });
  });

  it.each([
    ["no opening line", "kind: a\nid: b\n---\n", "header"],
    ["no closing line", "---\nkind: a\nid: b\n", "header"],
    ["a missing key", "---\nkind: a\n---\n", "id"],
    ["an unknown key", "---\nkind: a\nid: b\ncolor: red\n---\n", "color"],
    ["a duplicate key", "---\nkind: a\nid: b\nid: c\n---\n", "id"],
    ["an empty value", "---\nkind: a\nid:  \n---\n", "id"],
    ["a line that is not a pair", "---\nkind: a\nnonsense\n---\n", "header"],
    ["an empty file", "", "header"],
  ])("rejects %s", (_name, text, field) => {
    let caught: unknown;
    try {
      parseContentHeader(text, "f.md", spec);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(ContentError);
    expect((caught as ContentError).file).toBe("f.md");
    expect((caught as ContentError).field).toBe(field);
  });
});

describe("headerInteger", () => {
  it("reads a whole number", () => {
    expect(headerInteger({ order: "12" }, "order", "f.md", 1)).toBe(12);
  });

  it.each([["1.5"], ["-1"], ["two"], [""]])("rejects %j", (raw) => {
    expect(() => headerInteger({ order: raw }, "order", "f.md")).toThrow(ContentError);
  });

  it("rejects a missing key and a value under the minimum", () => {
    expect(() => headerInteger({}, "order", "f.md")).toThrow(ContentError);
    expect(() => headerInteger({ order: "0" }, "order", "f.md", 1)).toThrow(/at least 1/);
  });
});
