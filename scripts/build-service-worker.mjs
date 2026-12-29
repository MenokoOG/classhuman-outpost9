// Write out/sw.js: the service worker template plus the list of every file
// in out/ with a hash of its content. Run it last in the build, after the
// Content Security Policy is written into the pages.
// Usage: node scripts/build-service-worker.mjs
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
// Node 24 strips types natively, so the TypeScript constant is imported as is.
import { BASE_PATH } from "../src/lib/site-config.ts";

const ROOT = resolve(fileURLToPath(new URL("../out", import.meta.url)));
const TEMPLATE = fileURLToPath(new URL("./service-worker-template.js", import.meta.url));
const SCOPE = `${BASE_PATH}/`;
const OUTPUT = "sw.js";
/** Browsers refuse a single cached response this large on some devices, and no course file should come near it. */
const MAX_FILE_BYTES = 2 * 1024 * 1024;

async function listFiles(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...(await listFiles(path)));
    else found.push(path);
  }
  return found;
}

/** The URL path the browser asks for to get a file of out/. A folder's index.html answers the folder path. */
function urlPathFor(file) {
  const parts = relative(ROOT, file).split(sep);
  if (parts.at(-1) === "index.html") parts[parts.length - 1] = "";
  return new URL(parts.map(encodeURIComponent).join("/"), `http://localhost${SCOPE}`).pathname;
}

const files = (await listFiles(ROOT)).filter((file) => relative(ROOT, file) !== OUTPUT).sort();
if (!files.some((file) => relative(ROOT, file) === "index.html")) throw new Error(`build-service-worker: no index.html in ${ROOT}. Run next build first.`);

const precache = [];
let bytes = 0;
for (const file of files) {
  const content = await readFile(file);
  if (content.byteLength > MAX_FILE_BYTES) throw new Error(`build-service-worker: ${file} is over 2 MiB. Shrink it or leave it out on purpose.`);
  bytes += content.byteLength;
  precache.push([urlPathFor(file), createHash("sha256").update(content).digest("hex").slice(0, 16)]);
}
for (const required of [SCOPE, `${SCOPE}offline/`]) {
  if (!precache.some(([path]) => path === required)) throw new Error(`build-service-worker: the build has no ${required} page.`);
}

const version = createHash("sha256").update(JSON.stringify(precache)).digest("hex").slice(0, 16);
const template = await readFile(TEMPLATE, "utf8");
const worker = template
  .replace('"__VERSION__"', JSON.stringify(version))
  .replace('"__SCOPE__"', JSON.stringify(SCOPE))
  .replace("__PRECACHE__", JSON.stringify(precache));
if (worker.includes("__VERSION__") || worker.includes("__SCOPE__") || worker.includes("__PRECACHE__")) {
  throw new Error("build-service-worker: the template still holds a placeholder.");
}
await writeFile(join(ROOT, OUTPUT), worker);
console.log(`build-service-worker: version ${version}, ${precache.length} files, ${bytes} bytes to keep offline.`);
