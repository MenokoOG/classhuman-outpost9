import type { Sha256 } from "@/progress-file/progress-file-format";

/**
 * SHA-256 from the browser's Web Crypto. Returns null where it is missing,
 * for example a page opened over plain http, so callers can say why export
 * and import are off.
 */
export function webCryptoSha256(crypto: Pick<Crypto, "subtle"> | undefined = globalThis.crypto): Sha256 | null {
  const subtle = crypto?.subtle;
  if (!subtle) return null;
  return async (text) => {
    const digest = await subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  };
}
