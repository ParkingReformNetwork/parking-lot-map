# Maintainability pass over all the code

**Order**: PRs 1 to 4 in parallel, then PRs 5, 6 and 7 in sequence.

## Context

This is the first pass, so it surveyed all the code, on 2027-01-01 at #406. The workflows, `vendor/bootstrap.css` and the agent
skills were only skimmed, and the GeoJSON was read only for its shape. The search of
the city picker, from #407, was not reviewed.

What the map does stays as it is. The problems, roughly by how much they get in the way:

- **Most browser tests are in one file**, `integration.test.ts` of `primary`. It has 460 lines and changed 13 times in a year,
  more than any other source file, because `.claude/rules/tests.md` sends every browser test there.
- **Arguments are easy to swap.** `updateCoordinates()` and `updateParkingLots()` take the same two paths in opposite orders,
  and it still typechecks.
- **Types allow what can't happen**: a city with reforms but no link to them, and a lookup that claims to always find a city.
  `CommonCityStats` is common to one app.
- **One fact is written many times**: the arrow of an external link 30 times, and each app's description 3 times.

## Decisions

- **Score card numbers are stored as numbers**, and the app formats them. All 782 values come out exactly as they are written
  today.
- **The benchmark is split, and its comparison becomes TypeScript**, so that both share the type of the results.
- **Left alone:**
  - `ViewStateManager`, although it mostly passes calls on to `Observable`. `subscribeToCity()` reads well where it is used.
  - `data.ts` and `main.ts`, which are nearly the same in both apps. `import.meta.glob()` needs a literal path, so each app
    needs its own, and PR 6 leaves little in them.
  - Unused variables in `css/theme/`. They cost nothing, and removing them makes it harder to compare with the reform map.
  - `vendor/bootstrap.css`, which overlaps with `_resets.scss`. Merging them means checking every rule in every browser.
  - `viteConfig.ts`. It holds four subjects, but each is short, and they are read together.
- *Rejected: the compiler's `noUncheckedIndexedAccess`. It gives 28 errors today, 12 of them in the benchmark. The one that
  could hide a missing city goes away with PR 6.*
- **For `/test-rigor`, not this pass**: the browser tests of both apps, where `ct` repeats two of `primary`'s.

## PR 1 (done): Split the browser tests by subject

Each subject gets one file in an app's `tests/`, which holds both its unit and its browser tests. `integration.test.ts` goes
away. `primary` groups its files in `header/` and `map/`, as `packages/shared/src/js/` does, and keeps the rest directly in
`tests/`.

| File in `primary` | Browser tests it gets |
| --- | --- |
| `header/cityPicker.test.ts` | all about the list of cities and its search |
| `scorecard.test.ts` | the score card of a chosen city, with its details staying open |
| `map/layersMenu.test.ts` | both on a small touchscreen |
| `header/share.test.ts` | the three about copying the link, and the full-screen link. PR 4 moves that link to `fullScreen.ts`, so its test moves too |
| `address.test.ts` | the two about opening a link, and the two about the address bar |
| `map/position.test.ts` | the three about clicking a boundary, and the city closest to the center. `dragMap()` goes here |
| `map/parkingLots.test.ts` | which lots load, and the message when they don't |

- **One way to open the map.** `loadMap()` and `openMap()` do the same job, so keep `openMap()`, which waits for the score card.
  Put it with `setZoom()` and `zoomOut()` in `packages/shared/tests/mapUtils.ts`.
- **Add `chooseCity(page, name)` and `expectCity(page, name)`** there. They replace 6 copies of the clicks and most of the 11
  uses of `.scorecard-title`. `getCurrentCity()` and `getAllCityPickerValues()` go away, since they read the page without waiting
  for it.
- “correctly load the city score card” formats every line again, which the unit tests of `formatScorecard()` cover. It becomes
  part of the test that the details stay open, which checks the title and the type of the city. PR 5 then doesn't need to
  change it.
- **In `.claude/rules/tests.md`**, a browser test goes in the file of its subject, which is what stops one file from growing
  back.
- `ct`'s `integration.test.ts` becomes part of its `cityPicker.test.ts`.

## PR 2 (done): Split the scripts' shared code by subject

`base.ts` holds the arguments, the city IDs, reading files, the boundaries and the parking lots.

- **Split it** into `args.ts`, `cityId.ts`, `newShape.ts`, `cityBoundaries.ts` and `parkingLots.ts`. `cityId.ts` gets
  `readCityStats()`, `findCityId()`, `createCityId()` and `compareIds()`. `readJson()` joins `writeJson()` in `formatJson.ts`,
  renamed to `json.ts`.
- **No more `addCity: boolean`.** `findCityId()` and `createCityId()` check whether the city exists before anything is
  written, so the scripts can share:
  - `readNewShape(path)`, which checks that the file has one feature. That check is written twice today.
  - `setBoundary(boundaries, cityId, shape)`, which is pure, and returns the boundaries in order with this one added or
    replaced.
  - `createParkingLots(cityId, shape)`, also pure. Every file of parking lots holds only its ID and its shape, so an update
    writes the same as an addition.
- **`add-city` reads both update files before it writes either.** Today it writes the parking lots first, so that a bad file
  leaves no boundary behind for the next run to add again.
- **Tests call the pure functions**, and so no longer rewrite `tests/data/`. Delete the files there that were only for that, and
  the warning in `AGENTS.md`.
- **`parseCityIdFromJson()` and `createNewCityId()` become one `createCityId()`**, with their tests and `lodash-es`.
- `runScript()` drops its check for a test environment, since no test imports a script that calls it.
- In `dataFolder.test.ts`, check the order with `compareIds()`, which is what writes it. Its first test names a file that no
  longer exists, and one in `base.test.ts` says “exactly 1 argument” for two.
- In the README, the prerequisite is Node.js, not NPM.

## PR 3 (done): Split the benchmark and port its comparison

- `benchmark.ts` keeps the arguments and the order of the steps. `benchmark/measure.ts` gets what runs in the browser, and
  `benchmark/report.ts` the statistics, the tasks and the printing. `benchmark/compare.ts` gets the comparison, so that a test
  can import it.
- `compare-benchmarks.py` becomes `compare-benchmarks.ts`, run as `pnpm -F scripts compare-benchmarks <before> <after>`. It
  shares the type of the JSON and the formatting of times and sizes.
- Shorten the comments, which explain some things twice.
- Before deleting the Python, run both on the same two results, and check that they print the same numbers. Update the README.

## PR 4 (done): Write each link and description once

- **Draw the arrow of an external link in CSS**, with `::after` and `mask`, from a file in `assets/images/`. This removes 30
  copies of the SVG, along with `icons.ts`, whose only use in TypeScript is this arrow. The README's part on icons gets shorter.
  In a trial, only the acknowledgments looked different: an arrow that starts a line moves right by its margin. Expect new
  images for the About popup and the open score card. Biome asks for a `<title>` in the SVG file. High contrast mode replaces
  the color of the arrow, which hides it, so the CSS sets `LinkText` there.
- **Move the `<head>` tags about the page to `page-tags.html`**, with a title, a description, a URL and an image from each app.
  `<title>` stays in each app, since `ct`'s differs from the title it shares. Parse the built pages before and after, and check
  that the tags are the same.
- **Keep the full-screen link in one file.** `share.ts` sets its address, and `fullScreen.ts` hides it. With both in
  `fullScreen.ts`, the header no longer needs `fullscreenUrl`: the link starts `hidden`, and shows in an iframe once it has its
  address. Biome needs an exception for a link without `href`.

## PR 5 (done): Store score card numbers as numbers

Every entry changes, so the two other changes to the data come along:

```ts
// shared
interface BaseCityStats { name: string; percentage: number; population: number }

// primary
type CityStats = BaseCityStats & {
  cityType: string;
  urbanizedAreaPopulation: number;
  parkingScore: number | null;
  reforms: { status: string; url: string } | null;
  maintainerEmail: string | null;
};
```

- **`reforms` and `url` become one value**, since a city has both or neither. “links to the details of every city's reforms”
  goes away, because the typechecker now checks that. It does so only thanks to the `satisfies` in each app's `data.ts`: the
  JSON's keys aren't `CityId`s, so assigning it to a `Record<CityId, T>` checks no city. PR 6 has to keep that check.
- **`contribution` becomes `maintainerEmail`**, which is what it holds.
- `CommonCityStats` goes away, and `formatReformLine()` moves to `primary`, with its test.
- Convert the files with a throwaway script. Check that each formatted number equals the old text, including New York's 0.4%. No
  screenshot changes.
- `add-city` keeps its “FILL ME IN” text in every field, so its entry has the type `Placeholders<CityStats>`. Its
  example for `cityType`, “Core City”, is wrong: the data has `core`, `principal` and `suburb`.
- In `dataFolder.test.ts`, the formats become ranges, such as 0 to 100 for a percentage, and `cityType` is checked too.
- The README says to write numbers without commas or “%”.

## PR 6: Look up cities in a `Map`

`Record<CityId, T>` claims that every ID has a value, so the compiler can't see a missing city.

- **Each app's `data.ts` exports one `DataSet`**, whose stats and parking lots are a `ReadonlyMap` by `CityId`.
  `keyByFileName()` becomes the function that makes those keys, and the loader no longer builds file names.
- **`CityEntry` becomes `City`, with `stats` and `boundary`**, which is called `layer` today. `createCityBoundaries()` returns
  only the cities, and throws if one has no stats.
- `cityIdKeys()` and `cityIdEntries()` go away. `getCityEntry()` stays as `getCity()`, for its error.
- Each boundary handles its own click, so the ID isn't read from the GeoJSON a second time.
- `declare module "*.geojson"` replaces both `@ts-expect-error` comments.
- `bootstrapApp()` takes a `defaultCity`. It is `initialCity` today, next to an `initialCityId` that comes from the URL.
- Delete the pane `"fixed"` in `createMap.ts`, which nothing uses.

## PR 7: Separate loading parking lots from choosing the city

`setCityByMapPosition()` also loads the parking lots in view.

- Split it into one function for each, both on `moveend`.
- Extract `findCentralCity()`, which takes the center and the cities in view, and returns the closest or `null`. Unit tests: the
  closest wins, a distance of 0 counts as the closest, and no cities gives `null`. Today's loop treats 0 as no distance at all.
- Name the zoom below which a click on a boundary is ignored. It is a bare `7` today, next to the named `MIN_ZOOM_TO_LOAD_LOTS`.

## Verification

For each PR, `pnpm lint && pnpm check && pnpm test`. Also:

- PRs 4, 5, 6 and 7: build both apps, and run `test-dist` and `pnpm screenshots` for each. Only PR 4 changes an image.
- PRs 2 and 5: run `add-city`, `update-lots` and `update-city-boundaries` on a real city, look at `git diff`, and restore
  the files.
- PRs 6 and 7: open both maps. Choose a city, click a boundary, pan to another city, and zoom out.
