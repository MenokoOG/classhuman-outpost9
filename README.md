# Outpost 9 Python course

A free Python course from classHuman AI. You learn Python by keeping a Mars base alive: 9 tracks, 51 lessons, 317 quiz questions and 8 practice exams. Eight tracks each follow one Python Institute exam. This course isn't affiliated with the Python Institute.

Status: in development. Nothing is published yet.

## Develop

You need Node.js 24 (see `.nvmrc`) and npm. Run these from the repository root.

```bash
npm ci
```

```bash
npm run lint
```

```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run build
```

```bash
npm run test:e2e
```

`npm run build` writes the static site to `out/` in three steps: `next build`, then `scripts/add-csp-hashes.mjs` writes a Content Security Policy into each page, then `scripts/build-service-worker.mjs` writes `out/sw.js`. The order matters, and [ADR 0003](docs/adr/0003-browser-hardening.md) says why. The end-to-end tests serve `out/` at `http://127.0.0.1:4173/classhuman-outpost9/`, the same sub-path GitHub Pages uses. They need Playwright's Chromium: `npx playwright install chromium`.

### Content

Course content lives in `content/` as Markdown files with a small typed header: one `course.md`, then one folder per module with `module.md`, `lessons/` and `quizzes/`. The build fails if a file is malformed, an ID repeats, or a quiz points at a lesson that doesn't exist.

The content mirrors the Outpost 9 Python Course artifact. To count what `content/` holds:

```bash
node scripts/content-count-report.mjs
```

If you have the artifact's `lessons.json`, pass its path to compare both sides. The same file turns on a field-by-field parity test: `OUTPOST9_ARTIFACT_JSON=/path/to/lessons.json npm test`. Without it that test is skipped.

### Progress

Progress stays in the reader's browser, in localStorage under the key `classhuman-outpost9:progress:v1`. It holds the lessons marked done and the latest and best result of each practice exam. Nothing is sent to a server.

The Progress page downloads that state as a Markdown file, `outpost9-progress-YYYY-MM-DD.md`, and reads one back. The file carries a SHA-256 checksum, so a damaged or hand-edited file is rejected. The checksum does not prove who made the file: results are self-reported. [ADR 0002](docs/adr/0002-progress-file-format.md) documents the format and every rejection code.

The code is in three units. `src/progress/` holds the state, its validator and the store. `src/progress-file/` writes and reads the file and makes no browser call. `src/content/course-index.ts` builds the small list of IDs both need.

### Offline

The first visit saves the whole course on the device, about 11 MB. After that it opens with no network. The service worker is only built by `npm run build`, so `npm run dev` runs without it. A new release waits until the reader presses "Reload to update".

Most end-to-end tests block the service worker so they see the server's files directly. `e2e/offline.spec.ts` and `e2e/no-data-egress.spec.ts` turn it on.

### Secret scan

`npm run scan:secrets` runs [gitleaks](https://github.com/gitleaks/gitleaks) over the git history and over `out/`. It looks for the binary at `.tools/gitleaks`, then on your `PATH`. CI downloads version 8.30.1 and verifies its checksum.

## Decisions

Architecture decisions are recorded in [docs/adr](docs/adr).

## Security

See [SECURITY.md](SECURITY.md).

## License

Code and course content are under the Apache License 2.0. See [LICENSE](LICENSE).

The fonts (Chakra Petch, Nunito Sans, JetBrains Mono) are bundled from the Fontsource packages and stay under the SIL Open Font License 1.1.
