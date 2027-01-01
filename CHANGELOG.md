# Changelog

All notable changes to this project are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.1] - 2027-01-01

### Added

- "How this site works" has a new section, "Why so much code?". It says what classHuman AI believes about code.

### Changed

- The footer on every page now has the copyright line, the license line and a link to "How this site works", like the FSAD course's footer. The offline status stays.

## [1.0.0] - 2026-12-29

### Added

- Repository bootstrap: license, line-ending rules, README and this changelog.
- Next.js 16 static export scaffold with strict TypeScript, served under the `/classhuman-outpost9` base path, with a placeholder home route.
- ESLint, Vitest with an 80% coverage floor, and Playwright tests that run against the static build.
- A local server script that serves `out/` under the base path, and a secret scan script for the git history and the build output.
- CI workflow with pinned actions and read-only permissions, Dependabot config and `SECURITY.md`.
- ADR 0001: record architecture decisions.
- Course content as Markdown files with a typed header: 9 modules, 51 lessons and 317 quiz questions, converted from the Outpost 9 Python Course artifact. Code samples show their recorded output. The in-browser code runner is left out.
- Content unit: parsers, a build-time validator that fails the build on a missing field, a duplicate ID or a broken link, and a renderer with raw HTML off.
- Home, module, lesson and practice exam pages in the artifact's look: per-track palettes, self-hosted fonts and hero scenes.
- Lesson checks with instant feedback, and timed practice exams with a score, a verdict and right answers per lesson. The exam clock can be turned off.
- `scripts/content-count-report.mjs`, which counts what `content/` holds and compares it with the artifact.
- Progress saved in the browser under one versioned key: lessons marked done, and the latest and best result of each practice exam. Every read from storage is validated.
- "Mark lesson done" on each lesson, a count of lessons done with a Start or Continue button on the home page, a progress bar and best exam score per track.
- A Progress page: see what is saved, download it as a readable Markdown file, bring a file back after a confirm step, and reset.
- Progress file format version 1 with a SHA-256 checksum. A file that is too large, not text, malformed, from another format version or course, changed after export, or that names unknown items is rejected with a clear message and changes nothing.
- A banner when the browser cannot save progress, when saved progress cannot be read, and when it names items the course no longer has.
- The trainer notes switch is remembered in the browser.
- ADR 0002: progress file format.
- Offline use: a service worker saves the whole course on the first visit. Lessons, practice exams and progress then work with no network. A page that is not part of the course shows an offline message with a link home.
- "A new version of the course is ready" prompt. A new release waits until the reader presses "Reload to update".
- A footer line that says whether the course is saved for offline use and whether the browser is offline.
- A web app manifest scoped to the base path.
- A Content Security Policy in every page, built from hashes of the page's inline scripts, with no `unsafe-inline` and no `unsafe-eval`.
- Error boundaries around each unit, and console logging at unit boundaries that holds a unit, a route and an error code only.
- End-to-end tests for offline use, the update prompt, the policy, data egress and accessibility. Axe reports zero WCAG 2.2 AA violations on every page type in light and dark colors.
- ADR 0003: browser hardening and offline use.
- A "How this site works" page at `/how-it-works/`, linked from the top bar of every page. It covers what the course holds, where progress is saved, the progress file and its format with a generated example, offline use and privacy. The Progress page links to the file format section.
- App icons: a "9" in the heading font, as five PNG files in `public/icons/`. The manifest now lists a 192 pixel icon, a 512 pixel icon and a maskable 512 pixel icon, and each page links a favicon and an Apple touch icon. A browser that supports it can offer to install the site as an app. `scripts/make-icons.mjs` redraws the files.
- ADR 0004: app icons.
- `.github/workflows/deploy.yml`: a `v*.*.*` tag on `main` runs the CI gates, deploys `out/` to GitHub Pages and smoke checks the live site. Running it by hand with the previous tag is the rollback. The workflow has not run yet.
- `scripts/smoke-check.mjs`: checks that the home page, one lesson and one practice exam render, with up to 60 seconds of retries per check. A page passes on HTTP 200 plus text that only that kind of page holds. With `--expect-version`, which the deploy workflow passes, the home page must also carry the release version. That proves the new release is the one served.
- Screenshots in `docs/screenshots/`, shown in the README.

### Changed

- `npm run build` now also writes the policy into each page and builds the service worker.
- Starting a practice exam moves focus to the questions, and "Try again" moves it back to the start button.
- At 760 pixels wide and below, the top bar is two rows: the site name and where you are, then the links. It is 100 pixels tall, so a focus ring fits inside it. On a screen that is also 480 pixels tall or less, the bar scrolls away with the page.
- The version is 1.0.0. Progress files written from this release carry `appVersion: 1.0.0`.

### Fixed

- A scrollable code sample with a label now has a role, so assistive technology reads the label.
