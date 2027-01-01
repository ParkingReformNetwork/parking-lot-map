# Make the score card readable for everyone

**Order**: PRs 1 and 2 in parallel.

## Context

An axe scan of both apps, a walk through with the keyboard, and the theme's colors turned up these. The picker's own problems are
in `city-picker.md`.

- **The title is hard to read.** `$teal` on white has a contrast of 2.07 to 1. WCAG asks for 3 to 1 for large text. Links have 4.57,
  which passes.
- **Choosing a city tells a screen reader nothing.** The score card's content is replaced without a word.
- **“Additional details” closes on every change of city**, because `subscribeScorecard` rebuilds the whole card. Comparing two cities'
  scores takes an extra click each time, for everyone.
- The page has no `<main>`, and the score card is a region with no name.

## Decisions

- **Only text gets a darker teal.** The header's line and the donate button keep `$teal`, which is PRN's color. The same hue at 29%
  lightness has a contrast of 4.86. The reform map shares this theme, so it should get the color too.
- **The card stays in the page, and only its contents change.** That keeps the details open, and it is what lets a screen reader
  announce the change.
- **Only the title and the percentage are announced**, since panning changes the city too and the full list would be a lot to hear.
- *Rejected: an axe check in CI, because it didn't report the title's contrast, and Choices.js's own errors would have to be
  ignored.*

## PR 1: A title you can read, and named parts of the page

- Add `$teal-dark` to `_colors.scss`, and use it in `_scorecard.scss`.
- Put the score card, the logo and the map in a `<main>` in both apps. `body` is a flex column that stretches `#map`, so `<main>` has to
  take over that layout.
- Give the score card an `aria-label`, and drop its `role="region"`, which `<section>` already has once it is named.

## PR 2 (done): The score card updates in place

- All of the score card's markup is in `scorecard.html`, `hidden` until `subscribeScorecard` first fills it in. The formatters return
  text and a flag for the community warning, rather than the header's HTML.
- The title and percentage are in a polite live region. The community warning is outside it, so that it isn't announced.
- `subscribeScorecard` also clears the message about parking lots that didn't load, which used to go away with the redraw.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
- With VoiceOver, choose a city and hear its name and percentage once.
- Look at both apps at 335×600, the size that `_breakpoints.scss` names, and on a computer. The map still fills the page.
