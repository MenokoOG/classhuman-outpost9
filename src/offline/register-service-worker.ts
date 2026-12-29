/**
 * Registers the service worker and reports what the reader needs to know:
 * whether the course is saved for offline use, and whether a new version is
 * waiting. A new version never takes over by itself while a page is open.
 */

export type OfflineStatus = "off" | "pending" | "ready" | "unsupported" | "failed";

export interface OfflineSnapshot {
  readonly status: OfflineStatus;
  /** True when a new version is installed and waiting for the reader's go-ahead. */
  readonly updateReady: boolean;
}

export interface OfflineController {
  snapshot(): OfflineSnapshot;
  subscribe(listener: () => void): () => void;
  /** Register the worker. Call once, in the browser. */
  start(): void;
  /** Let the waiting version take over, then reload the page. */
  applyUpdate(): void;
}

export interface OfflineOptions {
  /** `navigator.serviceWorker`, or undefined where the browser has none. */
  readonly getContainer: () => ServiceWorkerContainer | undefined;
  readonly scriptUrl: string;
  readonly scope: string;
  readonly reload: () => void;
  /** Called with a code when registration or install fails. */
  readonly onError: (code: string) => void;
  /** False in development, where no worker is built. */
  readonly enabled: boolean;
}

export const SKIP_WAITING_MESSAGE = { type: "SKIP_WAITING" } as const;

export function createOfflineController(options: OfflineOptions): OfflineController {
  const listeners = new Set<() => void>();
  let current: OfflineSnapshot = { status: options.enabled ? "pending" : "off", updateReady: false };
  let registration: ServiceWorkerRegistration | undefined;
  let updateRequested = false;

  const publish = (change: Partial<OfflineSnapshot>): void => {
    current = { ...current, ...change };
    for (const listener of listeners) listener();
  };

  const fail = (code: string): void => {
    publish({ status: "failed" });
    options.onError(code);
  };

  const watch = (worker: ServiceWorker | null, container: ServiceWorkerContainer): void => {
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      // "installed" with a controller present means an older version still runs this page.
      if (worker.state === "installed" && container.controller) publish({ updateReady: true });
      if (worker.state === "activated") publish({ status: "ready", updateReady: false });
      if (worker.state === "redundant" && !registration?.active) fail("INSTALL_FAILED");
    });
  };

  return {
    snapshot: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start() {
      if (!options.enabled) return;
      const container = options.getContainer();
      if (!container) return publish({ status: "unsupported" });
      container.addEventListener("controllerchange", () => {
        if (updateRequested) options.reload();
      });
      container
        .register(options.scriptUrl, { scope: options.scope })
        .then((registered) => {
          registration = registered;
          if (registered.active) publish({ status: "ready" });
          if (registered.waiting && container.controller) publish({ updateReady: true });
          watch(registered.installing, container);
          registered.addEventListener("updatefound", () => watch(registered.installing, container));
        })
        .catch(() => fail("REGISTER_FAILED"));
    },
    applyUpdate() {
      const waiting = registration?.waiting;
      if (!waiting) return;
      updateRequested = true;
      waiting.postMessage(SKIP_WAITING_MESSAGE);
    },
  };
}
