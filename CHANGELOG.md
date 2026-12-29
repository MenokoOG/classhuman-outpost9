# Changelog

All notable changes to this project are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
