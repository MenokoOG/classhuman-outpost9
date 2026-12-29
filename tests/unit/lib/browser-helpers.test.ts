// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadText } from "@/lib/download-text";
import { FILE_FORMAT_ANCHOR, fileFormatPath, howItWorksPath, progressPath } from "@/lib/routes";
import { createStoredFlag } from "@/lib/stored-flag";
import { MemoryStorage, namedError } from "../../fixtures/progress-samples";

afterEach(() => vi.restoreAllMocks());

describe("createStoredFlag", () => {
  it("is off until set, saves as words, and tells subscribers once per change", () => {
    const storage = new MemoryStorage();
    const flag = createStoredFlag("k", () => storage);
    const listener = vi.fn();
    const unsubscribe = flag.subscribe(listener);
    expect(flag.get()).toBe(false);
    flag.set(true);
    flag.set(true);
    expect(flag.get()).toBe(true);
    expect(storage.items.get("k")).toBe("on");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    flag.set(false);
    expect(storage.items.get("k")).toBe("off");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("loads a saved value and treats anything but \"on\" as off", () => {
    const storage = new MemoryStorage();
    const flag = createStoredFlag("k", () => storage);
    storage.items.set("k", "on");
    flag.load();
    expect(flag.get()).toBe(true);
    storage.items.set("k", "<script>");
    flag.load();
    expect(flag.get()).toBe(false);
  });

  it("holds the value in memory where storage fails or is missing", () => {
    const storage = new MemoryStorage();
    storage.failWith = namedError("SecurityError");
    const broken = createStoredFlag("k", () => storage);
    broken.set(true);
    broken.load();
    expect(broken.get()).toBe(true);
    const missing = createStoredFlag("k", () => null);
    missing.set(true);
    expect(missing.get()).toBe(true);
    missing.load();
    expect(missing.get()).toBe(false);
  });
});

describe("downloadText", () => {
  it("offers the text as a named file and frees the blob URL", async () => {
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return "blob:test";
    });
    URL.revokeObjectURL = vi.fn();
    const clicked: { download: string; href: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ download: this.download, href: this.href });
    });
    downloadText("notes.md", "# hi", "text/markdown;charset=utf-8");
    expect(clicked).toEqual([{ download: "notes.md", href: "blob:test" }]);
    expect(blobs[0]?.type).toBe("text/markdown;charset=utf-8");
    expect(blobs[0]?.size).toBe(4);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:test");
    expect(document.querySelector("a")).toBeNull();
  });
});

describe("progressPath", () => {
  it("ends with a slash like every route", () => {
    expect(progressPath()).toBe("/progress/");
  });
});

describe("howItWorksPath and fileFormatPath", () => {
  it("ends with a slash like every route", () => {
    expect(howItWorksPath()).toBe("/how-it-works/");
  });

  it("points at the file format section of the explainer", () => {
    expect(FILE_FORMAT_ANCHOR).toBe("file-format");
    expect(fileFormatPath()).toBe("/how-it-works/#file-format");
  });
});
