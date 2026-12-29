# 4. App icons

Date: 2026-12-29

## Status

Accepted

Supersedes one sentence of [ADR 0003](0003-browser-hardening.md): "No icon source exists yet, so the manifest has none." The rest of ADR 0003 stands.

## Context

Chromium browsers offer to install a site as an app only when its manifest names icons, at least one of 192 pixels and one of 512. ADR 0003 left the manifest without icons because the course it mirrors has no logo and no favicon. So the site worked offline but could not be installed, and browser tabs showed a blank icon.

Any icon is therefore new art. The owner ruled on 2026-12-29 that it is the digit "9" in the heading font.

## Decision

The icon is a "9" set in Chakra Petch 700, the font of every heading on the site. It is drawn in the first track's ink, `#2b0b05`, on the first track's orange, `#ff6b4a`. Both colors come from `src/styles/palettes.css` (`.t-pcep.r0`, `--i1` on `--f1`), where the site already uses them as a pair. Their contrast is 6.47 to 1.

`scripts/make-icons.mjs` draws the files with the Chromium that Playwright installs for the end-to-end tests and the font file from `@fontsource/chakra-petch`. It writes five PNG files to `public/icons/`:

| File | Size | Shape | Used by |
| --- | --- | --- | --- |
| `icon-192.png` | 192 | rounded square | manifest, purpose `any`, and the page's icon link |
| `icon-512.png` | 512 | rounded square | manifest, purpose `any` |
| `icon-maskable-512.png` | 512 | full square, digit inside the middle 80% | manifest, purpose `maskable` |
| `apple-touch-icon-180.png` | 180 | full square, no transparent pixel | the page's `apple-touch-icon` link |
| `favicon-32.png` | 32 | rounded square | the page's icon link |

The script is run by hand and its output is committed. It is not a build step, so the build does not need a browser.

The manifest lists the first three files. `src/app/layout.tsx` links the favicon, the 192 pixel icon and the Apple touch icon through the Next.js metadata API. Every path sits under the base path.

## Alternatives considered

- **A drawn logo.** Rejected. The course has none, and inventing a mark goes further than the ruling.
- **An SVG icon.** Rejected. Text in an SVG needs the font embedded or turned into outlines, and iOS wants a PNG for the home screen anyway.
- **Drawing the icons during the build.** Rejected. It would make every build, including the one in CI, start a browser to redraw five files that do not change.
- **A new image library to draw them.** Rejected. The Playwright browser is already installed, so no dependency is added.
- **A `favicon.ico` file.** Left out. A project site on GitHub Pages cannot serve the origin's `/favicon.ico`, and every current browser reads the PNG link.

## Consequences

- The manifest now meets the icon requirement for installing the site as an app. Install behavior on real devices still has to be checked by hand after the first deploy.
- The files are served from the site's own origin, so the Content Security Policy (`img-src 'self'`, `manifest-src 'self'`) needs no change.
- The service worker keeps every file in the build, so the five icons are stored for offline use. Together they are about 32 KB.
- If the heading font or the first track's colors change, the icons do not follow. Someone has to run the script again and commit the result.
- A unit test checks that each manifest icon exists with the size the manifest states. An end-to-end test checks that the built site serves them and links the Apple touch icon.
