import { describe, expect, it, vi } from "vitest";
import { createOfflineController, SKIP_WAITING_MESSAGE } from "@/offline/register-service-worker";
import { asContainer, FakeContainer, FakeWorker } from "../../helpers/fake-service-worker";

function setup(container: FakeContainer | null = new FakeContainer(), enabled = true) {
  const reload = vi.fn();
  const onError = vi.fn();
  const controller = createOfflineController({
    enabled, reload, onError,
    getContainer: () => (container ? asContainer(container) : undefined),
    scriptUrl: "/base/sw.js", scope: "/base/",
  });
  const start = async () => {
    controller.start();
    await Promise.resolve();
    await Promise.resolve();
  };
  return { controller, container, reload, onError, start };
}

describe("offline controller", () => {
  it("does nothing when it is turned off, as in development", async () => {
    const { controller, container, start } = setup(new FakeContainer(), false);
    await start();
    expect(controller.snapshot()).toEqual({ status: "off", updateReady: false });
    expect(container?.calls).toEqual([]);
  });

  it("reports a browser with no service workers", async () => {
    const { controller, start } = setup(null);
    expect(controller.snapshot().status).toBe("pending");
    await start();
    expect(controller.snapshot().status).toBe("unsupported");
  });

  it("registers under the base path and is ready once the first worker activates", async () => {
    const { controller, container, start } = setup();
    const worker = new FakeWorker("installing");
    if (container) container.registration.installing = worker;
    const listener = vi.fn();
    controller.subscribe(listener);
    await start();
    expect(container?.calls).toEqual([{ url: "/base/sw.js", scope: "/base/" }]);
    expect(controller.snapshot()).toEqual({ status: "pending", updateReady: false });
    worker.become("installed");
    expect(controller.snapshot().updateReady).toBe(false);
    worker.become("activated");
    expect(controller.snapshot()).toEqual({ status: "ready", updateReady: false });
    expect(listener).toHaveBeenCalled();
  });

  it("is ready at once on a later visit", async () => {
    const { controller, container, start } = setup();
    if (container) container.registration.active = new FakeWorker("activated");
    await start();
    expect(controller.snapshot()).toEqual({ status: "ready", updateReady: false });
  });

  it("flags a new version that is waiting, and switches only when asked", async () => {
    const { controller, container, reload, start } = setup();
    if (!container) throw new Error("no container");
    const old = new FakeWorker("activated");
    container.controller = old;
    container.registration.active = old;
    await start();

    const next = new FakeWorker("installing");
    container.registration.installing = next;
    container.registration.emit("updatefound");
    next.become("installed");
    container.registration.waiting = next;
    expect(controller.snapshot()).toEqual({ status: "ready", updateReady: true });
    container.emit("controllerchange");
    expect(reload).not.toHaveBeenCalled();

    controller.applyUpdate();
    expect(next.messages).toEqual([SKIP_WAITING_MESSAGE]);
    next.become("activated");
    container.emit("controllerchange");
    expect(reload).toHaveBeenCalledTimes(1);
    expect(controller.snapshot()).toEqual({ status: "ready", updateReady: false });
  });

  it("flags a version that was already waiting when the page opened", async () => {
    const { controller, container, start } = setup();
    if (!container) throw new Error("no container");
    container.controller = new FakeWorker("activated");
    container.registration.active = container.controller;
    container.registration.waiting = new FakeWorker("installed");
    await start();
    expect(controller.snapshot().updateReady).toBe(true);
  });

  it("does nothing on applyUpdate when no version is waiting", async () => {
    const { controller, container, reload, start } = setup();
    await start();
    controller.applyUpdate();
    container?.emit("controllerchange");
    expect(reload).not.toHaveBeenCalled();
  });

  it("reports a registration that fails", async () => {
    const container = new FakeContainer();
    container.rejectWith = new Error("blocked");
    const { controller, onError, start } = setup(container);
    await start();
    expect(controller.snapshot().status).toBe("failed");
    expect(onError).toHaveBeenCalledWith("REGISTER_FAILED");
  });

  it("reports a first install that fails, and ignores a failed update while an older version still works", async () => {
    const first = setup();
    const worker = new FakeWorker("installing");
    if (first.container) first.container.registration.installing = worker;
    await first.start();
    worker.become("redundant");
    expect(first.controller.snapshot().status).toBe("failed");
    expect(first.onError).toHaveBeenCalledWith("INSTALL_FAILED");

    const later = setup();
    if (!later.container) throw new Error("no container");
    later.container.registration.active = new FakeWorker("activated");
    await later.start();
    const update = new FakeWorker("installing");
    later.container.registration.installing = update;
    later.container.registration.emit("updatefound");
    update.become("redundant");
    expect(later.controller.snapshot().status).toBe("ready");
    expect(later.onError).not.toHaveBeenCalled();
  });

  it("stops telling a listener that unsubscribed", async () => {
    const { controller, start } = setup(null);
    const listener = vi.fn();
    controller.subscribe(listener)();
    await start();
    expect(listener).not.toHaveBeenCalled();
  });
});
