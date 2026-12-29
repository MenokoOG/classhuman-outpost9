"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { logBoundaryError } from "@/lib/log-boundary-error";
import { withBasePath } from "@/lib/site-config";
import { createOfflineController, type OfflineController, type OfflineSnapshot } from "@/offline/register-service-worker";

interface OfflineContextValue {
  readonly controller: OfflineController;
  readonly initial: OfflineSnapshot;
}

const OfflineContext = createContext<OfflineContextValue | null>(null);

/** Owns the page's one service worker registration. Tests pass a controller. */
export function OfflineProvider({ children, controller }: { children: ReactNode; controller?: OfflineController }) {
  const [value] = useState<OfflineContextValue>(() => {
    const made =
      controller ??
      createOfflineController({
        enabled: process.env.NODE_ENV === "production",
        getContainer: () => ("serviceWorker" in navigator ? navigator.serviceWorker : undefined),
        scriptUrl: withBasePath("/sw.js"),
        scope: withBasePath("/"),
        reload: () => window.location.reload(),
        onError: (code) => logBoundaryError("offline", code),
      });
    return { controller: made, initial: made.snapshot() };
  });
  useEffect(() => value.controller.start(), [value]);
  return <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>;
}

export function useOffline(): OfflineSnapshot & { readonly applyUpdate: () => void } {
  const value = useContext(OfflineContext);
  if (!value) throw new Error("Offline components must be inside OfflineProvider");
  const { controller, initial } = value;
  const snapshot = useSyncExternalStore(controller.subscribe, controller.snapshot, () => initial);
  return { ...snapshot, applyUpdate: controller.applyUpdate };
}
