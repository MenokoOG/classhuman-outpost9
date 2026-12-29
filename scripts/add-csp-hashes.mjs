// Add a Content Security Policy to every HTML file in out/.
//
// GitHub Pages cannot send response headers, so the policy is a <meta> tag.
// Next.js writes inline <script> tags into each page, and a static export
// cannot use nonces. This script hashes every inline script of a page and
// allows exactly those hashes, so 'unsafe-inline' is never needed.
// Run it after `next build` and before the service worker is built, because
// the service worker records a hash of each finished file. See ADR 0003.
// Usage: node scripts/add-csp-hashes.mjs
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("../out", import.meta.url)));
const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;
const CHARSET = '<meta charSet="utf-8"/>';
const MARKER = 'http-equiv="Content-Security-Policy"';

/** The policy for one page, given the hashes of its inline scripts. */
export function policyFor(hashes) {
  return [
    "default-src 'self'",
    `script-src ${["'self'", ...hashes.map((hash) => `'sha256-${hash}'`)].join(" ")}`,
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join("; ");
}

async function htmlFiles(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...(await htmlFiles(path)));
    else if (entry.name.endsWith(".html")) found.push(path);
  }
  return found;
}

const files = await htmlFiles(ROOT);
if (files.length === 0) throw new Error(`add-csp-hashes: no HTML files in ${ROOT}. Run next build first.`);

let scripts = 0;
for (const file of files) {
  const html = await readFile(file, "utf8");
  if (html.includes(MARKER)) throw new Error(`add-csp-hashes: ${file} already has a policy. Build from a clean out/.`);
  if (!html.includes(CHARSET)) throw new Error(`add-csp-hashes: ${file} has no charset tag to anchor the policy.`);
  if (/<style[\s>]|\sstyle="/.test(html)) throw new Error(`add-csp-hashes: ${file} has an inline style, which the policy would block.`);
  const hashes = [...new Set([...html.matchAll(INLINE_SCRIPT)].map((match) => createHash("sha256").update(match[1], "utf8").digest("base64")))];
  scripts += hashes.length;
  // The policy goes right after the charset tag: early enough to cover every script, and it keeps the charset in the first bytes.
  const meta = `<meta ${MARKER} content="${policyFor(hashes)}"/>`;
  await writeFile(file, html.replace(CHARSET, `${CHARSET}${meta}`));
}
console.log(`add-csp-hashes: wrote a policy into ${files.length} pages, ${scripts} inline script hashes in all.`);
