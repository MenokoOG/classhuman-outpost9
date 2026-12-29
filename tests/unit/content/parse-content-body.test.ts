import { describe, expect, it } from "vitest";
import { ContentError } from "@/content/content-errors";
import { splitContentBlocks } from "@/content/parse-content-body";
import { parseFenceInfo } from "@/content/parse-fence-info";

describe("splitContentBlocks", () => {
  it("splits headings, text, fences, lists, fields and images", () => {
    const body = [
      "## Title", "", "First paragraph", "still first.", "", "Second paragraph.", "",
      "```python", "print('# not a heading')", "", "- not a list", "```", "",
      "- one", "- two", "", "Objectives: 1.1, 1.2", "", "![Alt text](/content/a.png)", "", "### Sub",
    ].join("\n");
    expect(splitContentBlocks(body, "f.md")).toEqual([
      { type: "heading", level: 2, text: "Title", line: 1 },
      { type: "text", markdown: "First paragraph\nstill first.\n\nSecond paragraph.", line: 3 },
      { type: "fence", info: "python", content: "print('# not a heading')\n\n- not a list", line: 8 },
      { type: "list", items: ["one", "two"], line: 14 },
      { type: "field", name: "Objectives", value: "1.1, 1.2", line: 17 },
      { type: "image", alt: "Alt text", src: "/content/a.png", line: 19 },
      { type: "heading", level: 3, text: "Sub", line: 21 },
    ]);
  });

  it("closes a long fence only on a marker of the same length", () => {
    const body = ["````text", "```python", "x = 1", "```", "````"].join("\n");
    expect(splitContentBlocks(body, "f.md")).toEqual([
      { type: "fence", info: "text", content: "```python\nx = 1\n```", line: 1 },
    ]);
  });

  it("keeps an empty fence and leading spaces in code", () => {
    expect(splitContentBlocks("```output\n```", "f.md")).toEqual([{ type: "fence", info: "output", content: "", line: 1 }]);
    expect(splitContentBlocks("```text\n  a\n\n```", "f.md")[0]).toMatchObject({ content: "  a\n" });
  });

  it("treats a numbered line and a 'Note:' line as text", () => {
    const blocks = splitContentBlocks("1. Testing shows defects.\n\nNote: this is text", "f.md");
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.type).toBe("text");
  });

  it("returns nothing for an empty body", () => {
    expect(splitContentBlocks("\n\n", "f.md")).toEqual([]);
  });

  it("rejects an unclosed fence", () => {
    expect(() => splitContentBlocks("```python\nx = 1", "f.md")).toThrow(/never closed/);
  });

  it.each([["# Level one"], ["#### Level four"]])("rejects the heading %j", (line) => {
    expect(() => splitContentBlocks(line, "f.md")).toThrow(ContentError);
  });
});

describe("parseFenceInfo", () => {
  it("reads a name, attributes and flags", () => {
    const info = parseFenceInfo('python file="outpost/__init__.py" new', "f.md", 3);
    expect(info.name).toBe("python");
    expect(info.attributes).toEqual({ file: "outpost/__init__.py" });
    expect([...info.flags]).toEqual(["new"]);
  });

  it("keeps spaces and symbols inside a quoted value", () => {
    expect(parseFenceInfo('console label="bash (Linux, macOS, WSL)"', "f.md", 1).attributes["label"]).toBe("bash (Linux, macOS, WSL)");
  });

  it.each([[""], ['file="a.py"'], ["python file=a.py"], ["Python"], ['python file="a'], ["python 3"]])("rejects %j", (info) => {
    expect(() => parseFenceInfo(info, "f.md", 1)).toThrow(ContentError);
  });
});
