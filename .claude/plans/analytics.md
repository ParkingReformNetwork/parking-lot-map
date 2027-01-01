# Count visitors again

## Context

Google Analytics has probably recorded nothing on the main map since 2026-07-08. #341 turned on Biome's HTML linter, and
its autofix for `noArguments` rewrote the snippet in `packages/primary/src/index.html`:

```diff
-    function gtag() {
-      dataLayer.push(arguments);
+    function gtag(...args) {
+      dataLayer.push(args);
```

`gtag.js` ignores a plain array. In a production build, the page as it is now sends no hits, and the page with `arguments`
restored sends them. The first deploy to prod after #341 was on 2026-07-08, and nobody has checked the reports yet.

## Decisions

- **The snippet keeps `arguments`, behind a `biome-ignore` that says why.** With that comment, `pnpm fix` leaves the snippet
  alone and `pnpm lint` passes.
- **A test owns this rule**, because nothing on the page looks wrong when it breaks.
- **This lands alone and first.** `faster-start.md` then moves the same snippet.

**Open:** the Connecticut map has no analytics at all. Is that on purpose?

## PR 1: Send visits to Google Analytics again

- Restore `arguments` in the snippet, with the `biome-ignore`.
- `AGENTS.md` says to read the diff after `pnpm fix`, since it also applies fixes that Biome calls unsafe. This one changed
  what the code does.
- Test: each entry that the snippet adds to `window.dataLayer` is an `Arguments` object, not an array. It makes no request to
  Google, so a test run is never counted as a visit.

## Verification

- `pnpm lint && pnpm check && pnpm test`.
- Before the deploy, look at the property's reports for a drop on 2026-07-08, which would confirm the cause.
- After the deploy to prod, open the map and see the visit in Analytics' Realtime report.
