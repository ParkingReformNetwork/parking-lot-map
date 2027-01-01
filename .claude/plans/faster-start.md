# Start the map without waiting for Google

This comes after `analytics.md`, which fixes the snippet that PR 1 moves.

## Context

The app starts on `window.onload` (`packages/shared/src/html/bootstrap.html`), so it waits for everything the page asks for.
That includes two requests to Google: the analytics script, and the Poppins stylesheet that `style.scss` imports. Until both
finish, the visitor sees an empty header and a gray page.

Time until the score card appears, in a production build served locally, with the requests slowed down on purpose:

| | Now | With both PRs |
| --- | --- | --- |
| Nothing slowed | 225 ms | 111 ms |
| Analytics takes 4 s | 4,322 ms | 76 ms |
| The font stylesheet takes 3 s | 3,315 ms | 57 ms |

Each is a single run, so only the large differences mean anything. For the second column, the font import was removed rather
than replaced by our own files.

## Decisions

- **The app still starts on `window.onload`.** *Rejected: starting as soon as the script loads, because WebKit runs the script
  before the styles apply. Leaflet then measured a map of 1264×645 that was really 1280×732. That may also be the Safari bug
  that the `invalidateSize()` call in `bootstrap.ts` works around.*
- **What moves is the slow part**: analytics waits for the page, and the fonts come from our own server.
- **Poppins keeps the three weights it has now** (400, 500 and 600), so nothing looks different.
- *Rejected: rounding the coordinates of the city boundaries, because it saves about 10 KB of a 114 KB page.*

## PR 1: Analytics loads after the map

- The snippet adds the `gtag.js` script on the window's `load` event. The calls to `gtag()` stay where they are, since
  `dataLayer` holds them until the script arrives.
- `bootstrap.html` gets a comment on why it waits for `load`.
- Test: with the request to `googletagmanager.com` never answered, the score card still appears.

## PR 2: Serve Poppins ourselves

- Put the Latin `woff2` files and their license, the SIL Open Font License, in `packages/shared/assets/fonts/`. Declare them in
  the theme's `_typography.scss` with `font-display: swap`, and drop the `@import` from `style.scss`.
- Test: loading the map asks nothing of `fonts.googleapis.com` or `fonts.gstatic.com`.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
- `pnpm -F scripts benchmark` before and after, on a quiet machine.
- On staging, open both maps in Safari on a Mac and an iPhone. The map fills the window on the first load.
