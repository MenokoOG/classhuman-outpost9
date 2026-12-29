import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BASE_PATH } from "@/lib/site-config";

const PUBLIC = fileURLToPath(new URL("../../../public", import.meta.url));
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: string;
}

function readIcons(): ManifestIcon[] {
  const manifest = JSON.parse(readFileSync(`${PUBLIC}/manifest.webmanifest`, "utf8")) as { icons?: ManifestIcon[] };
  return manifest.icons ?? [];
}

/** The file in public/ that a site URL under the base path is served from. */
function fileFor(src: string): string {
  return `${PUBLIC}${src.slice(BASE_PATH.length)}`;
}

/** Read a PNG's width and height from its IHDR chunk, which always comes first. */
function readPngHeader(file: string): { width: number; height: number } {
  const bytes = readFileSync(file);
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error(`${file} does not start with the PNG signature.`);
  if (bytes.toString("latin1", 12, 16) !== "IHDR") throw new Error(`${file} does not start with an IHDR chunk.`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe("the manifest icons", () => {
  it("lists a 192 and a 512 icon for any use and a 512 maskable icon", () => {
    expect(readIcons().map(({ sizes, purpose }) => `${sizes} ${purpose}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
  });

  it("keeps the maskable art in its own file", () => {
    const icons = readIcons();
    expect(new Set(icons.map(({ src }) => src)).size).toBe(icons.length);
  });

  it("gives every icon as a PNG under the base path", () => {
    for (const icon of readIcons()) {
      expect(icon.type, icon.src).toBe("image/png");
      expect(icon.src, icon.src).toMatch(new RegExp(`^${BASE_PATH}/icons/[a-z0-9-]+\\.png$`));
    }
  });

  it("points every icon at a file whose pixel size matches the manifest", () => {
    for (const icon of readIcons()) {
      const file = fileFor(icon.src);
      expect(existsSync(file), icon.src).toBe(true);
      const { width, height } = readPngHeader(file);
      expect(`${width}x${height}`, icon.src).toBe(icon.sizes);
    }
  });
});

describe("the icons the pages link", () => {
  it.each([
    ["apple-touch-icon-180.png", 180],
    ["favicon-32.png", 32],
  ])("has %s as a square PNG of %i pixels", (name, size) => {
    const { width, height } = readPngHeader(`${PUBLIC}/icons/${name}`);
    expect([width, height]).toEqual([size, size]);
  });
});
