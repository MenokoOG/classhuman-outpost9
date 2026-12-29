// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OfflineProvider } from "@/components/offline-provider";
import { OfflineStatus } from "@/components/offline-status";
import { ProgressImport } from "@/components/progress-import";
import { StorageBanner } from "@/components/storage-banner";
import { UnitErrorBoundary } from "@/components/unit-error-boundary";
import { UpdatePrompt } from "@/components/update-prompt";
import { errorCode, logBoundaryError } from "@/lib/log-boundary-error";
import { createOfflineController, type OfflineController } from "@/offline/register-service-worker";
import { PROGRESS_STORAGE_KEY } from "@/progress/progress-types";
import { MemoryStorage, namedError } from "../../fixtures/progress-samples";
import { asContainer, FakeContainer, FakeWorker } from "../../helpers/fake-service-worker";
import { makeStore, waitFor, WithProgress } from "../../helpers/progress";
import { button, cleanup, click, render } from "../../helpers/render";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function offline(container: FakeContainer | undefined, reload = vi.fn()): OfflineController {
  return createOfflineController({
    enabled: true, reload, onError: vi.fn(),
    getContainer: () => (container ? asContainer(container) : undefined),
    scriptUrl: "/sw.js", scope: "/",
  });
}
const settle = () => act(async () => void (await Promise.resolve()));

describe("OfflineStatus", () => {
  it("says the course is being saved, then that it is ready", async () => {
    const container = new FakeContainer();
    const worker = new FakeWorker("installing");
    container.registration.installing = worker;
    const page = render(
      <OfflineProvider controller={offline(container)}>
        <OfflineStatus />
      </OfflineProvider>,
    );
    await settle();
    expect(page.querySelector("[role=status]")?.textContent).toBe("Saving the course on this device for offline use.");
    act(() => worker.become("activated"));
    expect(page.textContent).toBe("Ready to use offline.");
  });

  it("says so where offline use is not available, and when the browser goes offline", async () => {
    const page = render(
      <OfflineProvider controller={offline(undefined)}>
        <OfflineStatus />
      </OfflineProvider>,
    );
    await settle();
    expect(page.textContent).toBe("Offline use is not available in this browser. The course works while you are online.");
    const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event("offline")));
    expect(page.textContent).toContain("You are offline. Offline use is not available");
    onLine.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event("online")));
    expect(page.textContent).not.toContain("You are offline.");
  });

  it("says a failed install plainly", async () => {
    const container = new FakeContainer();
    container.rejectWith = new Error("no");
    const page = render(
      <OfflineProvider controller={offline(container)}>
        <OfflineStatus />
      </OfflineProvider>,
    );
    await waitFor(() => expect(page.textContent).toBe("The course could not be saved for offline use. It works while you are online."));
  });

  it("makes its own controller, which stays off outside a production build", () => {
    const page = render(
      <OfflineProvider>
        <OfflineStatus />
        <UpdatePrompt />
      </OfflineProvider>,
    );
    expect(page.textContent).toBe("");
    expect(() => renderToStaticMarkup(<OfflineStatus />)).toThrow(/OfflineProvider/);
  });
});

describe("UpdatePrompt", () => {
  it("is an empty live region until a new version waits, then reloads when asked", async () => {
    const container = new FakeContainer();
    const old = new FakeWorker("activated");
    container.controller = old;
    container.registration.active = old;
    const reload = vi.fn();
    const page = render(
      <OfflineProvider controller={offline(container, reload)}>
        <UpdatePrompt />
      </OfflineProvider>,
    );
    await settle();
    expect(page.querySelector("[role=status]")?.textContent).toBe("");

    const next = new FakeWorker("installing");
    container.registration.installing = next;
    act(() => {
      container.registration.emit("updatefound");
      next.become("installed");
    });
    container.registration.waiting = next;
    expect(page.textContent).toContain("A new version of the course is ready. Your saved progress stays. An exam in progress starts over.");
    click(button(page, "Reload to update"));
    expect(next.messages).toEqual([{ type: "SKIP_WAITING" }]);
    act(() => container.emit("controllerchange"));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe("boundary logging (Gate 3)", () => {
  it("logs the unit, the route and a code, and nothing else", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    window.history.replaceState(null, "", "/classhuman-outpost9/progress/?secret=1#frag");
    expect(logBoundaryError("progress-file", "CHECKSUM_MISMATCH")).toEqual({ unit: "progress-file", route: "/classhuman-outpost9/progress/", code: "CHECKSUM_MISMATCH" });
    expect(spy).toHaveBeenCalledWith("[outpost9]", { unit: "progress-file", route: "/classhuman-outpost9/progress/", code: "CHECKSUM_MISMATCH" });
    expect(logBoundaryError("quiz", "answer was 3; DROP", "/x/").code).toBe("UNKNOWN");
  });

  it("takes a code from an error's class name, never from its message", () => {
    expect(errorCode(new TypeError("the student typed hunter2"))).toBe("TypeError");
    expect(errorCode(namedError("has spaces"))).toBe("UNKNOWN");
    expect(errorCode("a string")).toBe("UNKNOWN");
  });

  it("logs a failed save and unreadable saved data once each, without the data", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const storage = new MemoryStorage();
    storage.items.set(PROGRESS_STORAGE_KEY, '{"secret":"pcep-1"}');
    const store = makeStore(storage);
    render(
      <WithProgress store={store}>
        <StorageBanner />
      </WithProgress>,
    );
    expect(spy.mock.calls.map((call) => (call[1] as { code: string }).code)).toEqual(["READ_INVALID"]);
    storage.failWith = namedError("QuotaExceededError");
    act(() => store.markLessonComplete("m-a"));
    act(() => store.markLessonComplete("m-b"));
    expect(spy.mock.calls.map((call) => (call[1] as { code: string }).code)).toEqual(["READ_INVALID", "SAVE_QUOTA"]);
    expect(JSON.stringify(spy.mock.calls)).not.toContain("m-a");
    expect(JSON.stringify(spy.mock.calls)).not.toContain("secret");
  });

  it("logs a rejected file by its code, without the file name or contents", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const page = render(
      <WithProgress>
        <ProgressImport />
      </WithProgress>,
    );
    const input = page.querySelector<HTMLInputElement>("input[type=file]");
    if (!input) throw new Error("no input");
    Object.defineProperty(input, "files", { configurable: true, value: [new File(["my private notes"], "diary.md")] });
    await act(async () => void input.dispatchEvent(new Event("change", { bubbles: true })));
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
    expect(spy.mock.calls[0]?.[1]).toMatchObject({ unit: "progress-file", code: "NO_HEADER" });
    expect(JSON.stringify(spy.mock.calls)).not.toMatch(/diary|private/);
  });
});

describe("UnitErrorBoundary", () => {
  function Broken(): ReactNode {
    throw new RangeError("answers: 1,2,3");
  }

  it("shows what stopped, logs a code, and leaves the rest of the page alone", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const page = render(
      <>
        <UnitErrorBoundary unit="quiz">
          <Broken />
        </UnitErrorBoundary>
        <UnitErrorBoundary unit="progress">
          <p>Still here</p>
        </UnitErrorBoundary>
      </>,
    );
    expect(page.querySelector("[role=alert]")?.textContent).toBe("The questions stopped working. The rest of the course still works. Reload the page to try again.");
    expect(page.textContent).toContain("Still here");
    const entries = spy.mock.calls.filter((call) => call[0] === "[outpost9]");
    expect(entries).toEqual([["[outpost9]", { unit: "quiz", route: window.location.pathname, code: "RangeError" }]]);
  });

  it.each([
    ["content", "This page"],
    ["progress", "The progress display"],
    ["progress-file", "The progress file tools"],
    ["offline", "The offline status"],
  ] as const)("names the %s unit in plain words", (unit, words) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const page = render(
      <UnitErrorBoundary unit={unit}>
        <Broken />
      </UnitErrorBoundary>,
    );
    expect(page.textContent).toContain(`${words} stopped working.`);
  });
});
