"use client";

import { useSyncExternalStore } from "react";
import type { OfflineStatus as Status } from "@/offline/register-service-worker";
import { useOffline } from "./offline-provider";

const WORDS: Readonly<Record<Status, string>> = {
  off: "",
  pending: "Saving the course on this device for offline use.",
  ready: "Ready to use offline.",
  unsupported: "Offline use is not available in this browser. The course works while you are online.",
  failed: "The course could not be saved for offline use. It works while you are online.",
};

function subscribeToConnection(listener: () => void): () => void {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** One line in the footer: whether the course is saved for offline use, and whether the browser is offline now. */
export function OfflineStatus() {
  const { status } = useOffline();
  const online = useSyncExternalStore(subscribeToConnection, () => navigator.onLine, () => true);
  return (
    <p role="status" className="offline-status">
      {online ? "" : "You are offline. "}
      {WORDS[status]}
    </p>
  );
}
