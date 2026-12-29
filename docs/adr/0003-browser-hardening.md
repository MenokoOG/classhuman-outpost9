# 3. Browser hardening and offline use

Date: 2026-12-29

## Status

Accepted

2026-12-29: the last consequence below, that the manifest has no icons, is superseded by [ADR 0004](0004-app-icons.md).

2026-12-29: the owner chose the project site address, `https://menokoog.github.io/classhuman-outpost9/`, for version 1.0.0, with no custom domain. The custom domain is no longer an open question, and the shared-origin limit under "Storage on a shared origin" stands.

## Context

The site is a static export on GitHub Pages. Pages cannot send response headers, so every browser control has to live in the files themselves. The site shares its `github.io` origin with every other project site of the same account.

The course must also work offline after one online visit, and a new release must not swap files under a reader who is in the middle of an exam.

## Decision

### Content Security Policy by hash, in a meta tag

`scripts/add-csp-hashes.mjs` runs after `next build`. For each HTML file in `out/` it hashes every inline script with SHA-256 and writes this policy right after the charset tag, ahead of every script:

```
default-src 'self';
script-src 'self' 'sha256-…' 'sha256-…';
style-src 'self';
img-src 'self';
font-src 'self';
connect-src 'self';
manifest-src 'self';
worker-src 'self';
object-src 'none';
base-uri 'self';
form-action 'none'
```

Next.js writes its page data as inline scripts, and a static export cannot use nonces. Hashing them per page means the policy needs neither `'unsafe-inline'` nor `'unsafe-eval'`. The script stops the build if a page already has a policy, has no charset tag, or holds an inline style.

To keep this possible, the app uses no inline styles. Track palettes are CSS classes, and the progress bar is a `<progress>` element. Fonts are self-hosted and code is highlighted at build time, so no other host is needed.

What the policy does: an injected inline script, an inline event handler, `eval`, and any request to another origin are refused. `e2e/hardening.spec.ts` checks each of these, and checks that the site itself runs with no violation.

What a meta tag cannot do: `frame-ancestors`, `report-uri` and `sandbox` are ignored in a meta policy. The site cannot forbid being framed, and it cannot report violations. The first is accepted because the site has no login and no action worth clickjacking beyond a reset the reader must confirm. The second matches the rule that nothing is sent anywhere.

### A hand-written service worker

`scripts/build-service-worker.mjs` runs last. It lists every file in `out/` with a hash of its content and writes `out/sw.js` from `scripts/service-worker-template.js`.

- **Install** fetches each listed file and stores it under its path plus its content hash. A file whose hash is already stored is not fetched again. If any fetch fails, the install fails and the old version stays.
- **Fetch** answers a GET or HEAD for a listed path from the stored copy, always. A page load for an unlisted path goes to the network. If that fails, the reader gets the saved `/offline/` page with status 503.
- **Activate** deletes stored entries the new list does not name, then takes control of open pages.
- **Update**. A new worker installs beside the old one and waits. The page shows "A new version of the course is ready" with a "Reload to update" button. Only that button, or closing every tab, lets it take over. Files never change under an open page.

The scope is the base path, `/classhuman-outpost9/`, so the worker cannot touch other sites on the origin.

The spec assumed `workbox-build`. On install, version 7.4.1 brought 3 moderate advisories through `glob` and `minimatch` (CWE-400, CWE-405, CWE-116), 179 packages and no patched release. Lawrence chose the spec's named alternative on 2026-12-29. The cost is that this project owns the cache versioning. `e2e/offline.spec.ts` covers offline reading, an offline quiz, the fallback page and the update flow.

### Storage on a shared origin

Other project sites under the same account can read and write this site's localStorage. Keys are namespaced (`classhuman-outpost9:…`), and every read is validated as untrusted input (ADR 0002). Full isolation needs a custom domain, which is an open question for the owner.

### Logging

`src/lib/log-boundary-error.ts` is the only place the app logs a failure. An entry holds the unit, the route path and an error code. It never holds progress, answers, a file name, file contents or an error message. Entries go to the browser console and nowhere else. Each unit's UI sits in a `UnitErrorBoundary`, so one unit failing leaves the others working and shows what stopped.

## Alternatives considered

- **`'unsafe-inline'` for scripts.** This is what the Next.js docs show for a static site. Rejected because it removes most of the policy's value.
- **No policy.** Rejected. The site renders text from an uploaded file and from shared storage, and the policy is the second line of defense behind React's escaping.
- **workbox-build.** See above.
- **Letting a new version take over at once (`skipWaiting` on install).** Rejected because the page would then run old scripts against new files.

## Consequences

- The build is three steps in a fixed order: `next build`, the policy, the service worker. `npm run build` runs all three. The worker must be last, because it records the hash of each finished page.
- Any new inline style, or a library that needs `eval`, breaks the build or the hardening test. That is intended.
- A change to how Next.js emits inline scripts could break the hash step. The hardening test loads every page type and fails on any violation.
- The first visit downloads the whole course, about 11 MB, in the background. After that the course opens with no network.
- A reader who never presses "Reload to update" gets the new version the next time they open the course with no other tab of it open.
- Installing the site as an app needs icons in the manifest. No icon source exists yet, so the manifest has none.
