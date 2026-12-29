// Serve the static export in out/ under the base path, the way GitHub Pages
// serves a project site. Used by the end-to-end tests and for local checks.
// Usage: node scripts/serve-out.mjs [port]
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
// Node 24 strips types natively, so the TypeScript constant is imported as is.
import { BASE_PATH } from "../src/lib/site-config.ts";

const ROOT = resolve(fileURLToPath(new URL("../out", import.meta.url)));
const PORT = Number(process.argv[2] ?? process.env.PORT ?? 4173);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

async function findFile(urlPath) {
  const relative = normalize(decodeURIComponent(urlPath.slice(BASE_PATH.length))).replace(/^[/\\]+/, "");
  const target = resolve(ROOT, relative);
  if (target !== ROOT && !target.startsWith(ROOT + sep)) return null;
  for (const candidate of [target, join(target, "index.html")]) {
    const info = await stat(candidate).catch(() => null);
    if (info?.isFile()) return candidate;
  }
  return null;
}

function send(response, status, file) {
  response.writeHead(status, {
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    "Cache-Control": "no-store",
  });
  createReadStream(file).pipe(response);
}

const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const inSite = pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`);
    const file = inSite ? await findFile(pathname) : null;
    if (file) return send(response, 200, file);
    const notFound = join(ROOT, "404.html");
    if (await stat(notFound).catch(() => null)) return send(response, 404, notFound);
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
  } catch (error) {
    console.error("serve-out: request failed", request.url, error);
    response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" }).end("Server error");
  }
});

const rootInfo = await stat(ROOT).catch(() => null);
if (!rootInfo?.isDirectory()) {
  console.error(`serve-out: ${ROOT} does not exist. Run "npm run build" first.`);
  process.exit(1);
}
server.listen(PORT, "127.0.0.1", () => {
  console.log(`serve-out: http://127.0.0.1:${PORT}${BASE_PATH}/`);
});
