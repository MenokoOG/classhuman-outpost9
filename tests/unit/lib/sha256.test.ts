import { describe, expect, it } from "vitest";
import { webCryptoSha256 } from "@/lib/sha256";

describe("webCryptoSha256", () => {
  it("hashes text to 64 lowercase hex characters", async () => {
    const hash = webCryptoSha256();
    expect(await hash?.("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(await hash?.("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(await hash?.("é")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("returns null where Web Crypto is missing", () => {
    expect(webCryptoSha256({ subtle: undefined as unknown as SubtleCrypto })).toBeNull();
  });
});
