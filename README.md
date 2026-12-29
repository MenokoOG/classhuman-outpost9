# Outpost 9 Python course

A free Python course from classHuman AI. You learn Python by keeping a Mars base alive.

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

### Secret scan

`npm run scan:secrets` runs [gitleaks](https://github.com/gitleaks/gitleaks) over the git history and over `out/`. It looks for the binary at `.tools/gitleaks`, then on your `PATH`. CI downloads version 8.30.1 and verifies its checksum.

## Decisions

Architecture decisions are recorded in [docs/adr](docs/adr).

## Security

See [SECURITY.md](SECURITY.md).

## License

Code and course content are under the Apache License 2.0. See [LICENSE](LICENSE).
