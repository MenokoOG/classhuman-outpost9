// Draw the app icons: a "9" in the heading font (Chakra Petch 700) in the
// first track's ink on the first track's orange. Writes PNG files into
// public/icons/. The output is committed, so this is not a build step. Run it
// by hand only when the art has to change, then commit the new files.
// Usage: node scripts/make-icons.mjs
// It needs the Chromium that Playwright installed for the end-to-end tests
// (npx playwright install chromium). It reads the font from node_modules and
// makes no network request.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const FONT_FILE = fileURLToPath(new URL("../node_modules/@fontsource/chakra-petch/files/chakra-petch-latin-700-normal.woff2", import.meta.url));
const OUTPUT = fileURLToPath(new URL("../public/icons", import.meta.url));

/** The first track's first accent pair, as src/styles/palettes.css has it (.t-pcep.r0: --f1 and --i1). Contrast 6.47:1. */
const FILL = "#ff6b4a";
const INK = "#2b0b05";
const GLYPH = "9";

/**
 * One entry per file.
 * radius: corner radius as a share of the side. 0 is a full square with no transparent pixel.
 * glyph: height of the digit as a share of the side.
 * A maskable icon is cut to a shape by the device, and only the middle circle, 80% of the side, is sure to show.
 * A digit 46% tall fits inside that circle with room to spare.
 */
const ICONS = [
  { file: "icon-192.png", size: 192, radius: 0.18, glyph: 0.58 },
  { file: "icon-512.png", size: 512, radius: 0.18, glyph: 0.58 },
  { file: "icon-maskable-512.png", size: 512, radius: 0, glyph: 0.46 },
  { file: "apple-touch-icon-180.png", size: 180, radius: 0, glyph: 0.56 },
  { file: "favicon-32.png", size: 32, radius: 0.18, glyph: 0.66 },
];

/** Runs in the page. Draws one icon on a canvas and returns it as a PNG data URL. */
async function drawIcon({ size, radius, glyph, fill, ink, text, fontUrl }) {
  const face = new FontFace("Icon Display", `url(${fontUrl})`, { weight: "700" });
  document.fonts.add(await face.load());

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No 2D canvas in this browser.");

  context.fillStyle = fill;
  context.beginPath();
  context.roundRect(0, 0, size, size, size * radius);
  context.fill();

  // Size the font so the digit itself, not its line box, has the wanted height, then centre the digit's ink box.
  context.font = '700 100px "Icon Display"';
  const probe = context.measureText(text);
  const probeHeight = probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent;
  if (!(probeHeight > 0)) throw new Error("The digit measured as empty. The font did not load.");
  context.font = `700 ${(100 * size * glyph) / probeHeight}px "Icon Display"`;
  const box = context.measureText(text);
  const width = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
  const height = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
  context.fillStyle = ink;
  context.textBaseline = "alphabetic";
  context.textAlign = "left";
  context.fillText(text, (size - width) / 2 + box.actualBoundingBoxLeft, (size - height) / 2 + box.actualBoundingBoxAscent);

  return canvas.toDataURL("image/png");
}

const fontUrl = `data:font/woff2;base64,${(await readFile(FONT_FILE)).toString("base64")}`;
await mkdir(OUTPUT, { recursive: true });

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ offline: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.setContent("<!doctype html><title>icons</title>");
  for (const { file, size, radius, glyph } of ICONS) {
    const dataUrl = await page.evaluate(drawIcon, { size, radius, glyph, fill: FILL, ink: INK, text: GLYPH, fontUrl });
    const prefix = "data:image/png;base64,";
    if (!dataUrl.startsWith(prefix)) throw new Error(`make-icons: ${file} did not come back as a PNG.`);
    const png = Buffer.from(dataUrl.slice(prefix.length), "base64");
    await writeFile(join(OUTPUT, file), png);
    console.log(`make-icons: ${file}, ${size} x ${size}, ${png.byteLength} bytes.`);
  }
} finally {
  await browser.close();
}
