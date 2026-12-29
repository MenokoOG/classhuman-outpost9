"use client";

import { useMemo, useSyncExternalStore } from "react";
import { webCryptoSha256 } from "@/lib/sha256";
import type { Sha256 } from "@/progress-file/progress-file-format";

const never = (): (() => void) => () => undefined;

/**
 * The browser's SHA-256, or null where Web Crypto is missing (a page opened
 * over plain http or from a file). The server render assumes it is there.
 */
export function useSha256(): Sha256 | null {
  const available = useSyncExternalStore(never, () => webCryptoSha256() !== null, () => true);
  return useMemo(() => (available ? webCryptoSha256() : null), [available]);
}

export const NO_CRYPTO_MESSAGE =
  "This page was not opened over https, so the browser cannot make or check a progress file's checksum. Download and upload are off.";
