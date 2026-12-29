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

`npm run build` writes the static site to `out/`. The end-to-end tests serve `out/` at `http://127.0.0.1:4173/classhuman-outpost9/`, the same sub-path GitHub Pages uses. They need Playwright's Chromium: `npx playwright install chromium`.

### Content

Course content lives in `content/` as Markdown files with a small typed header: one `course.md`, then one folder per module with `module.md`, `lessons/` and `quizzes/`. The build fails if a file is malformed, an ID repeats, or a quiz points at a lesson that doesn't exist.

The content mirrors the Outpost 9 Python Course artifact. To count what `content/` holds:

```bash
node scripts/content-count-report.mjs
```

If you have the artifact's `lessons.json`, pass its path to compare both sides. The same file turns on a field-by-field parity test: `OUTPOST9_ARTIFACT_JSON=/path/to/lessons.json npm test`. Without it that test is skipped.

### Secret scan

`npm run scan:secrets` runs [gitleaks](https://github.com/gitleaks/gitleaks) over the git history and over `out/`. It looks for the binary at `.tools/gitleaks`, then on your `PATH`. CI downloads version 8.30.1 and verifies its checksum.

## Decisions

Architecture decisions are recorded in [docs/adr](docs/adr).

## Security

See [SECURITY.md](SECURITY.md).

## License

Code and course content are under the Apache License 2.0. See [LICENSE](LICENSE).

The fonts (Chakra Petch, Nunito Sans, JetBrains Mono) are bundled from the Fontsource packages and stay under the SIL Open Font License 1.1.
