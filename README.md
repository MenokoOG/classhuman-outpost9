# Outpost 9 Python course

A free Python course from classHuman AI. You learn Python by keeping a Mars base alive: 9 tracks, 51 lessons, 317 quiz questions and 8 practice exams. Eight tracks each follow one Python Institute exam. This course isn't affiliated with the Python Institute.

Status: version 1.0.0 is prepared and not published yet. The planned address is https://menokoog.github.io/classhuman-outpost9/. Nothing is live there until the first deploy.

## Screenshots

These were taken from the static build, served locally.

![The home page: the course title, a count of lessons done and a start button above a Mars scene.](docs/screenshots/home.png)

![The first lesson, "Wake the station", with links to its five sections.](docs/screenshots/lesson.png)

![The Progress page: lessons done, and the button that downloads a progress file.](docs/screenshots/progress.png)

![The "How this site works" page, open at its first two sections.](docs/screenshots/how-it-works.png)

<img src="docs/screenshots/practice-exam-phone-dark.png" width="320" alt="A practice exam at phone width in dark colors, with the first of 31 questions.">

## How it works

The site explains itself at `/how-it-works/`, linked from the top bar of every page. That page covers what the course holds, where progress is saved, the progress file and its format, offline use and privacy. The source is `src/app/how-it-works/page.tsx`. The counts and the example file on it are built from `content/` and the progress file code (`src/progress-file/example-progress-file.ts`), so they can't drift from the course.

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

The code is in three units. `src/progress/` holds the state, its validator and the store. `src/progress-file/` writes and reads the file and makes no browser call. It also builds the example file for the explainer, at build time. `src/content/course-index.ts` builds the small list of IDs both need.

### Offline

The first visit saves the whole course on the device, about 11 MB. After that it opens with no network. The service worker is only built by `npm run build`, so `npm run dev` runs without it. A new release waits until the reader presses "Reload to update".

Most end-to-end tests block the service worker so they see the server's files directly. `e2e/offline.spec.ts` and `e2e/no-data-egress.spec.ts` turn it on.

### Icons and installing

The manifest names three icons, and each page links a favicon and an Apple touch icon. With them a browser that supports it can offer to install the site as an app. The icon is a "9" in the heading font. [ADR 0004](docs/adr/0004-app-icons.md) records the choice.

The five PNG files in `public/icons/` are committed. To redraw them, run this and commit the result. It uses Playwright's Chromium and is not part of the build.

```bash
node scripts/make-icons.mjs
```

Installing has been checked against the local build only: the manifest, the icon files and the service worker are served as a browser expects. An install on a real phone or desktop is not tested yet.

### Secret scan

`npm run scan:secrets` runs [gitleaks](https://github.com/gitleaks/gitleaks) over the git history and over `out/`. It looks for the binary at `.tools/gitleaks`, then on your `PATH`. CI downloads version 8.30.1 and verifies its checksum.

## Deploy and roll back

`.github/workflows/deploy.yml` publishes a release to GitHub Pages. It has not run yet. Treat its first run as a test of the file.

It starts when a tag of the form `v1.2.3` is pushed, or when someone runs it by hand with a tag. It has three jobs, in order:

1. **verify** checks out the tag and refuses it if its commit is not on `main`. It also refuses a tag that does not match the version in `package.json`. Then it runs the same gates as CI: lint, typecheck, unit tests, build, `npm audit`, the secret scan and the end-to-end tests. It uploads `out/` for Pages.
2. **deploy** publishes that upload. It is the only job with write access, and it runs no project code.
3. **smoke** runs `scripts/smoke-check.mjs` against the address the deploy reports, with the release version from the tag.

The smoke check asks for three pages: the home page, the first lesson and the first practice exam. A page passes on HTTP 200 plus text that only that kind of page holds. With `--expect-version`, the home page must also carry that release version, which proves the new release is the one served. Each check retries every 5 seconds for up to 60 seconds, since Pages can take a moment to serve a new deploy. The script exits 1 if any check fails and 2 on a bad argument. You can point it at any copy of the site, with or without a version:

```bash
node scripts/smoke-check.mjs https://menokoog.github.io/classhuman-outpost9/ --expect-version 1.0.0
```

Nothing rolls back on its own. If the smoke job fails, the new release is live and a person decides. To roll back, open Actions, choose the deploy workflow, choose "Run workflow" and enter the previous release tag. That run goes through verify, deploy and smoke again with the older tag. A rollback can fail at verify, for example on a new advisory against the old tag's dependencies.

The workflow needs two repository settings, set once by the owner: the Pages source is "GitHub Actions", and the `github-pages` environment allows both the `main` branch and `v*.*.*` tags to deploy. It needs both because a manual rollback run starts on `main` and carries the tag only as an input. A tag ruleset that limits who can create `v*` tags is recommended: the tag-on-main check guards against mistakes and is not a security boundary.

## Decisions

Architecture decisions are recorded in [docs/adr](docs/adr).

## Security

See [SECURITY.md](SECURITY.md).

## License

Code and course content are under the Apache License 2.0. See [LICENSE](LICENSE).

The fonts (Chakra Petch, Nunito Sans, JetBrains Mono) are bundled from the Fontsource packages and stay under the SIL Open Font License 1.1.
