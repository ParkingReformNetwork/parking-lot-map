# Start the map without waiting for Google

## Context

The app starts on `window.onload` (`packages/shared/src/html/bootstrap.html`), so it waits for everything the page asks for.
That includes the Poppins stylesheet that `style.scss` imports from Google. Until it finishes, the visitor sees an empty header
and a gray page.

Time until the score card appeared, in one run of a production build served locally: when the stylesheet took 3 s, 3,315 ms. With
the import removed, 57 ms.

## Decisions

- **The app still starts on `window.onload`.** *Rejected: starting as soon as the script loads, because WebKit runs the script
  before the styles apply. Leaflet then measured a map of 1264×645 that was really 1280×732. That may also be the Safari bug
  that the `invalidateSize()` call in `bootstrap.ts` works around.*
- **What moves is the slow part**: the fonts come from our own server, as analytics already waits for `load`.
- **Poppins keeps the three weights it has now** (400, 500 and 600), so nothing looks different.
- *Rejected: rounding the coordinates of the city boundaries, because it saves about 10 KB of a 114 KB page.*

## PR 1: Serve Poppins ourselves

- Put the Latin `woff2` files and their license, the SIL Open Font License, in `packages/shared/assets/fonts/`. Declare them in
  the theme's `_typography.scss` with `font-display: swap`, and drop the `@import` from `style.scss`.
- Test: loading the map asks nothing of `fonts.googleapis.com` or `fonts.gstatic.com`.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
- `pnpm -F scripts benchmark` before and after, on a quiet machine.
- On staging, open both maps in Safari on a Mac and an iPhone. The map fills the window on the first load.
