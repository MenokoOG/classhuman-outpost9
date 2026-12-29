// @vitest-environment jsdom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProgressExport } from "@/components/progress-export";
import { ProgressImport } from "@/components/progress-import";
import { ProgressReset } from "@/components/progress-reset";
import * as download from "@/lib/download-text";
import { parseProgressFile } from "@/progress-file/parse-progress";
import { MAX_FILE_BYTES } from "@/progress-file/progress-file-format";
import { serializeProgress } from "@/progress-file/serialize-progress";
import type { ProgressStore } from "@/progress/progress-store";
import { bytes, COURSE, EMPTY, hash, MemoryStorage, namedError, serializeOptions, TYPICAL } from "../../fixtures/progress-samples";
import { makeStore, waitFor, WithProgress } from "../../helpers/progress";
import { button, cleanup, click, render } from "../../helpers/render";

const realCrypto = globalThis.crypto;
beforeEach(() => vi.setSystemTime(new Date(2026, 11, 29, 9, 0)));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.stubGlobal("crypto", realCrypto);
});

const page = (node: React.ReactNode, store: ProgressStore = makeStore()) => ({
  store,
  container: render(<WithProgress store={store}>{node}</WithProgress>),
});

describe("ProgressExport", () => {
  it("downloads a file that reads back as the same progress", async () => {
    const saved = vi.spyOn(download, "downloadText").mockImplementation(() => undefined);
    const store = makeStore();
    store.replace(TYPICAL);
    const { container } = page(<ProgressExport />, store);
    click(button(container, "Download progress file"));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    const [name, text, type] = saved.mock.calls[0] ?? [];
    expect(name).toBe("outpost9-progress-2026-12-29.md");
    expect(type).toBe("text/markdown;charset=utf-8");
    expect(text).toContain("appVersion: 0.1.0");
    expect(text).toContain("- m-a: Lesson A");
    const parsed = await parseProgressFile(bytes(text ?? ""), { hash, course: COURSE });
    expect(parsed.ok && parsed.state).toEqual(TYPICAL);
    expect(container.querySelector("[role=status]")?.textContent).toBe("Made outpost9-progress-2026-12-29.md. Look in your downloads folder.");
  });

  it("exports from memory when storage does not work (edge case 6)", async () => {
    const saved = vi.spyOn(download, "downloadText").mockImplementation(() => undefined);
    const storage = new MemoryStorage();
    storage.failWith = namedError("QuotaExceededError");
    const store = makeStore(storage);
    store.markLessonComplete("m-a");
    const { container } = page(<ProgressExport />, store);
    click(button(container, "Download progress file"));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(saved.mock.calls[0]?.[1]).toContain("- m-a: Lesson A");
  });

  it("says so when the file could not be made", async () => {
    vi.spyOn(download, "downloadText").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { container } = page(<ProgressExport />);
    click(button(container, "Download progress file"));
    await waitFor(() => expect(container.querySelector("[role=status]")?.textContent).toBe("The progress file could not be made. Nothing was downloaded."));
  });

  it("is off, with the reason, where Web Crypto is missing (edge case 12)", () => {
    vi.stubGlobal("crypto", {});
    const saved = vi.spyOn(download, "downloadText");
    const { container } = page(<ProgressExport />);
    expect(button(container, "Download progress file")?.disabled).toBe(true);
    expect(container.querySelector(".notice")?.textContent).toContain("not opened over https");
    click(button(container, "Download progress file"));
    expect(saved).not.toHaveBeenCalled();
  });
});

describe("ProgressImport", () => {
  const pick = async (container: HTMLElement, file: File): Promise<void> => {
    const input = container.querySelector<HTMLInputElement>("input[type=file]");
    if (!input) throw new Error("no file input");
    Object.defineProperty(input, "files", { configurable: true, value: [file] });
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });
  };
  const fileOf = (text: string | Uint8Array, name = "outpost9-progress-2026-12-29.md") => new File([text as BlobPart], name, { type: "text/markdown" });
  const goodFile = async () => fileOf(await serializeProgress(TYPICAL, serializeOptions));

  it("shows what a good file holds, and replaces progress only after the confirm", async () => {
    const store = makeStore();
    store.markLessonComplete("m-b");
    const { container } = page(<ProgressImport />, store);
    await pick(container, await goodFile());
    await waitFor(() => expect(container.querySelector("h3")?.textContent).toBe("Replace the progress in this browser?"));
    expect(container.querySelector(".confirm")?.textContent).toContain("outpost9-progress-2026-12-29.md holds 2 lessons done and 1 practice exam result. It was made on 2026-12-29.");
    expect(container.querySelector(".confirm")?.textContent).toContain("This browser holds 1 lesson done and 0 practice exam results.");
    expect(document.activeElement).toBe(container.querySelector(".import-panel"));
    expect(store.snapshot().state.completedLessons).toEqual(["m-b"]);

    click(button(container, "Replace my progress"));
    expect(store.snapshot().state).toEqual(TYPICAL);
    expect(container.querySelector("[role=status]")?.textContent).toBe("Progress restored from the file.");
    expect(container.querySelector(".confirm")).toBeNull();
  });

  it("leaves everything unchanged on Cancel (edge case 5)", async () => {
    const store = makeStore();
    store.markLessonComplete("m-b");
    const { container } = page(<ProgressImport />, store);
    await pick(container, await goodFile());
    await waitFor(() => expect(button(container, "Cancel")).toBeDefined());
    click(button(container, "Cancel"));
    expect(container.querySelector(".confirm")).toBeNull();
    expect(store.snapshot().state.completedLessons).toEqual(["m-b"]);
  });

  it("rejects a changed file with its message and leaves progress unchanged (AT-3.1)", async () => {
    const store = makeStore();
    store.markLessonComplete("m-b");
    const { container } = page(<ProgressImport />, store);
    const text = (await serializeProgress(TYPICAL, serializeOptions)).replace("- score: 2", "- score: 3");
    await pick(container, fileOf(text, "edited.md"));
    await waitFor(() => expect(container.querySelector("[role=alert]")).not.toBeNull());
    expect(container.querySelector("[role=alert]")?.textContent).toBe(
      "edited.md was not used. This file was changed or damaged after it was downloaded. Download a new one from the browser that holds your progress.Your progress in this browser is unchanged.",
    );
    expect(store.snapshot().state.completedLessons).toEqual(["m-b"]);
    expect(container.querySelector<HTMLInputElement>("input[type=file]")?.value).toBe("");
  });

  it("lists the unknown items of a file from a changed course, as text", async () => {
    const { container } = page(<ProgressImport />);
    await pick(container, fileOf(await serializeProgress({ ...EMPTY, completedLessons: ["old-1", "old-2"] }, serializeOptions)));
    await waitFor(() => expect(container.querySelectorAll("[role=alert] li")).toHaveLength(2));
    expect([...container.querySelectorAll("[role=alert] li")].map((item) => item.textContent)).toEqual(["old-1", "old-2"]);
  });

  it("rejects a file over 1 MB without reading it", async () => {
    const big = fileOf(new Uint8Array(MAX_FILE_BYTES + 1));
    const read = vi.spyOn(big, "arrayBuffer");
    const { container } = page(<ProgressImport />);
    await pick(container, big);
    await waitFor(() => expect(container.querySelector("[role=alert]")?.textContent).toContain("larger than 1 MB"));
    expect(read).not.toHaveBeenCalled();
  });

  it("says so when the browser cannot read the file", async () => {
    const file = fileOf("x");
    vi.spyOn(file, "arrayBuffer").mockRejectedValue(new Error("gone"));
    const { container } = page(<ProgressImport />);
    await pick(container, file);
    await waitFor(() => expect(container.querySelector("[role=alert]")?.textContent).toContain("The browser could not read this file. Choose it again."));
  });

  it("does not claim a save that failed", async () => {
    const storage = new MemoryStorage();
    const store = makeStore(storage);
    const { container } = page(<ProgressImport />, store);
    await pick(container, await goodFile());
    await waitFor(() => expect(button(container, "Replace my progress")).toBeDefined());
    storage.failWith = namedError("QuotaExceededError");
    click(button(container, "Replace my progress"));
    expect(container.querySelector("[role=status]")?.textContent).toBe("The file's progress is loaded for this visit, but it could not be saved in this browser.");
    expect(store.snapshot().state).toEqual(TYPICAL);
  });

  it("is off, with the reason, where Web Crypto is missing", async () => {
    vi.stubGlobal("crypto", {});
    const { container } = page(<ProgressImport />);
    expect(container.querySelector<HTMLInputElement>("input[type=file]")?.disabled).toBe(true);
    expect(container.querySelector(".notice")?.textContent).toContain("Download and upload are off");
    await pick(container, fileOf("x"));
    expect(container.querySelector("[role=alert]")).toBeNull();
  });

  it("ignores a change event with no file", async () => {
    const { container } = page(<ProgressImport />);
    const input = container.querySelector<HTMLInputElement>("input[type=file]");
    await act(async () => {
      input?.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });
    expect(container.querySelector(".import-panel")?.textContent).toBe("");
  });
});

describe("ProgressReset", () => {
  it("is off while there is nothing to remove", () => {
    expect(button(page(<ProgressReset />).container, "Reset progress")?.disabled).toBe(true);
  });

  it("removes progress only after the confirm", () => {
    const store = makeStore();
    store.replace(TYPICAL);
    const { container } = page(<ProgressReset />, store);
    click(button(container, "Reset progress"));
    expect(container.querySelector(".confirm")?.textContent).toContain("That is 2 lessons done and 1 practice exam result.");
    click(button(container, "Cancel"));
    expect(store.snapshot().state).toEqual(TYPICAL);

    click(button(container, "Reset progress"));
    click(button(container, "Remove my progress"));
    expect(store.snapshot().state).toEqual(EMPTY);
    expect(container.querySelector("[role=status]")?.textContent).toBe("Progress removed from this browser.");
    expect(button(container, "Reset progress")?.disabled).toBe(true);
  });
});
