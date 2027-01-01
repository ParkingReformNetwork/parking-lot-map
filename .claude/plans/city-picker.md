# Make the city picker's search find every match

## Context

`searchResultLimit` is 6, with no sign that there are more. “CA” shows 6 of 19 cities, and in Connecticut “Hartford” shows 6 of 9
districts. Raising the limit alone is worse: the matching is so loose that “CA” then finds 93 cities.

Some searches also stay after the picker closes, so it opens again with the old text and a short list. That happens after clicking
away from it, and after choosing the city that is already on screen. Choosing another city clears the search. So does Escape, though
in Safari the old text stays in the box.

The picker uses Choices.js 11. Version 11.0.1 was reverted in #274, because staging had no styles although the tests passed. The
tests now cover the production builds, but look at staging after any change to the picker.

## Decisions

- **The reform map follows later**, once this has been in prod for a while.
- **Search shows every match, with a Fuse.js `threshold` of 0.2.** That finds all 19 cities for “CA” plus Chicago and McAllen, and
  9 for “Hartford”. “st louis”, “albequerque” and “milwakee” still find their city. At 0.1, two of those three find nothing.
- *Rejected: writing our own picker, or using a plain `<select>`. Choices.js still has accessibility errors when its list is open,
  in how the list, its groups and its options are marked up. They come from the library.*

## PR 1: Search finds every match

- In `dropdown.ts`: `searchResultLimit: -1`, `fuseOptions: { threshold: 0.2 }`, and `label` in `searchFields`. Without `label`, typing
  “Austin, TX” in full finds nothing.
- `searchPlaceholderValue: "Search cities"`, which also names the box for a screen reader.
- Tests: “CA” lists every California city in the data, a misspelled city is found, and so is a full “Austin, TX”.
- See whether a search can be cleared whenever the picker closes, in a line or two.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
- On staging, in both maps, on a computer and on an iPhone: open the picker, search, choose a city, and open it again. On the iPhone,
  the keyboard opens and the page doesn't zoom in.
- With the keyboard alone: open, search, choose with the arrows and Enter, and close with Escape.
