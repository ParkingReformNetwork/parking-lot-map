# Upgrade the city picker to Choices.js 11

## Context

The picker uses Choices.js 10.2. Version 11 was tried on 2024-08-31 in #273, and reverted the same day in #274. The reform map did
the same in its #486 and #487.

**What went wrong**: on staging, the picker had no styles at all. The whole list of cities lay open across the page. The pull
request had passed because its tests only run the development server. The production build is first tested by the staging
deploy, after the merge.

**Why** isn't certain. 11.0.1 was one day old, and 11.0.2 fixed importing its stylesheets in webpack
([#1193](https://github.com/Choices-js/Choices/issues/1193)). But 11.0.1 builds correctly with today's Parcel, so the failure
can't be reproduced, and PR 1 guards against it whatever the cause was.

### 11.2.4, tried in production builds of both apps

Type checks and both apps' tests pass, apart from the unrelated popup test that `repo-upkeep.md` removes. At 1280 and 335 pixels
wide, the picker keeps its size, fonts and colors. What differs:

- It opens at the current city, instead of at the top of the list.
- Escape closes it. In 10.2 it didn't, after opening with a click.
- The `<select>` holds every city, not only the chosen one. A comment in `benchmark.ts` says otherwise.
- After choosing a city with Enter, then opening the picker again, no city was highlighted. Look at this by hand.
- One accessibility error is gone: an `aria-` attribute that isn't allowed on the chosen city.

### Search

`searchResultLimit` is 6, with no sign that there are more. “CA” shows 6 of 19 cities, and in Connecticut “Hartford” shows 6 of 9
districts. Raising the limit alone is worse: the matching is so loose that “CA” then finds 93 cities.

## Decisions

- **Test the production build in every pull request, before the upgrade.** That alone would have stopped #273.
- **Upgrade and change the search in separate PRs**, so a revert is small.
- **The reform map follows later**, once this has been in prod for a while.
- **Search shows every match, with a Fuse.js `threshold` of 0.2.** That finds all 19 cities for “CA” plus Chicago and McAllen, and
  9 for “Hartford”. “st louis”, “albequerque” and “milwakee” still find their city. At 0.1, two of those three find nothing.
- *Rejected: writing our own picker, or using a plain `<select>`. Choices.js still has accessibility errors when its list is open,
  in how the list, its groups and its options are marked up. They come from the library.*

## PR 1: Test what we ship

- In `tests.yaml`, build both apps and run `test-dist` for each, in place of their tests on the development server. The tests of
  `shared` and `scripts` stay as they are. On staging, both builds and both runs take under a minute.
- Test, in both apps: the list of cities is hidden until the picker is opened. Without styles it isn't, which is what #273 broke.
- To prove the guard, remove the Choices.js import from `style.scss` on a throwaway commit and see the job fail.

## PR 2: Move to Choices.js 11

- Upgrade to the latest 11.x in `shared`, `primary` and `ct`, and see whether the last two need to list it at all.
- See whether `_dropdown.scss` still needs the `padding-right` workaround, which #273 removed.
- Correct the comment in `benchmark.ts`, and check that the benchmark still changes the city.
- **Don't deploy to prod the same day.** Look at staging first, as Verification says.

## PR 3: Search finds every match

- In `dropdown.ts`: `searchResultLimit: -1`, `fuseOptions: { threshold: 0.2 }`, and `label` in `searchFields`. Without `label`, typing
  “Austin, TX” in full finds nothing.
- `searchPlaceholderValue: "Search cities"`, which also names the box for a screen reader.
- Tests: “CA” lists every California city in the data, a misspelled city is found, and so is a full “Austin, TX”.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
- On staging, in both maps, on a computer and on an iPhone: open the picker, search, choose a city, and open it again. On the iPhone,
  the keyboard opens and the page doesn't zoom in.
- With the keyboard alone: open, search, choose with the arrows and Enter, and close with Escape.
