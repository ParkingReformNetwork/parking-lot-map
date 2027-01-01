# Maintainability pass over all the code

**Order**: PRs 1 to 3 in parallel, then PR 4 once #407 has landed, then PR 5, then PRs 6 to 9 in parallel, then PRs 10, 11 and
12 in sequence.

## Context

This is the first pass, so it surveyed all the code, on 2027-01-01 at #406. The workflows, `vendor/bootstrap.css` and the agent
skills were only skimmed, and the GeoJSON was read only for its shape. #407, which was open, replaces the search of the city
picker. It was read so that the names below fit it, but not reviewed.

What the map does stays as it is. The problems, roughly by how much they get in the way:

- **Most browser tests are in one file**, `integration.test.ts` of `primary`. It has 460 lines and changed 13 times in a year,
  more than any other source file, because `.claude/rules/tests.md` sends every browser test there.
- **The scripts guess a city's ID from its name.** That is a bug for McAllen and for cities that are already on the map.
- **Names mislead.** The city picker has three names. `layout/` holds the clipboard, the address bar and the Leaflet map.
  `updateCoordinates()` and `updateParkingLots()` take the same two paths in opposite orders, so swapping them still typechecks.
- **Types allow what can't happen**: a city with reforms but no link to them, and a lookup that claims to always find a city.
  `CommonCityStats` is common to one app.
- **One fact is written many times**: the arrow of an external link 30 times, and each app's description 3 times.

## Decisions

- **“City picker” is the one name** for the control that chooses a city. Choices.js's own class names stay.
- **The hidden `#lots-toggle` goes.** It has no test and no docs, and nobody is known to use it.
- **Score card numbers are stored as numbers**, and the app formats them. All 782 values come out exactly as they are written
  today.
- **The benchmark is split, and its comparison becomes TypeScript**, so that both share the type of the results.
- **#407 lands before PR 4**, which renames the files that it changes. It also finishes `city-picker.md`.
- **Left alone:**
  - `ViewStateManager`, although it mostly passes calls on to `Observable`. `subscribeToCity()` reads well where it is used.
  - `data.ts` and `main.ts`, which are nearly the same in both apps. `import.meta.glob()` needs a literal path, so each app
    needs its own, and PR 11 leaves little in them.
  - Unused variables in `css/theme/`. They cost nothing, and removing them makes it harder to compare with the reform map.
  - `vendor/bootstrap.css`, which overlaps with `_resets.scss`. Merging them means checking every rule in every browser.
  - `viteConfig.ts`. It holds four subjects, but each is short, and they are read together.
- *Rejected: the compiler's `noUncheckedIndexedAccess`. It gives 28 errors today, 12 of them in the benchmark. The one that
  could hide a missing city goes away with PR 11.*
- **For `/test-rigor`, not this pass**: the browser tests of both apps, where `ct` repeats two of `primary`'s.

## PR 1 (done): Keep test runs out of Google Analytics

A bug: every browser test of `primary` that stays open long enough sends a visit to the live Google Analytics, on our computers
and in CI. The tests also load map tiles from Stadia Maps.

- In `playwrightConfig.ts` and `screenshotsConfig.ts`, launch the browser with
  `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost`, from one shared constant. No test can forget
  it, and all of `primary`'s tests pass with it.
- Delete `blockOtherSites()`, and the route in `analytics.test.ts` that stops visits from being counted.
- No new test. *Rejected: blocking in `loadMap()`, because several tests open the page without it.*

## PR 2 (done): Look up cities by the name on the map

Two bugs with one cause, which is that the scripts turn the name into an ID without looking at the data:

- `update-lots 'primary' 'McAllen, TX'` fails, since it looks for `mc-allen-tx` and the ID is `mcallen-tx`.
  `update-city-boundaries` has the same problem.
- `add-city` with a city that is already on the map replaces its score card with placeholders, and adds a second boundary.

The fix:

- The `update-*` scripts find the ID in `city-stats.json` by `name`. If it isn't there, the error says to use the name on the
  map, or `add-city` for a new city.
- `add-city` stops before it writes anything if the name or the ID is taken.
- `add-city` writes the parking lots before the boundary. Otherwise, a bad file of parking lots left a boundary behind, and the
  next run added a second one.
- `findCityId()` and `createNewCityId()` are in `base.ts`, next to `readCityStats()`.
- Unit tests: the ID comes from the data and not from the name, an unknown name is an error, and so is adding a city that
  exists. The second replaces “errors if city cannot be found in the original data and add not set”.
- *Rejected: renaming the ID to `mc-allen-tx`, because it would break links to McAllen.*

## PR 3 (done): Remove the hidden parking lots toggle

Delete `#lots-toggle` from `primary`'s `index.html`, and `handleLotsToggle()` from `ParkingLotLoader.ts`.

## PR 4 (done): Call the city picker one thing

Only names change, and no screenshot does. The left column has the names after #407.

| Now | Then |
| --- | --- |
| `city-ui/dropdown.ts`, `initDropdown()` | `city-ui/cityPicker.ts`, `initCityPicker()` |
| `city-ui/dropdownUtils.ts` | `city-ui/cityPickerContents.ts` |
| `dropdownRequest.ts` of each app, `createDropdownRequest()` | `cityPicker.ts`, `createCityPickerContents()` |
| `DropdownRequest`, with `value` in both cases | `CityPickerContents`, with `cities` or `groups` |
| `DropdownGroupRequest`, `DropdownText` | `CityPickerGroup`, `CityPickerText` |
| `_dropdown.scss`, `zindex.$dropdown`, `#city-dropdown` | `_city-picker.scss`, `zindex.$city-picker`, `#city-picker` |

- Rename the tests and their files to match, and “city toggle” in the README.
- Drop the class `header-dropdown`, which nothing uses.
- The comment in `ct`'s `overrides.scss` says that it widens the header. It widens the picker.

## PR 5: Group the shared code by part of the page

Only moves and names, in `packages/shared/src/js/`. `city-ui/`, `layout/` and `map-layers/` go away.

| Now | Then |
| --- | --- |
| `city-ui/cityPicker.ts`, `city-ui/cityPickerContents.ts`, `city-ui/citySearch.ts`, `layout/about.ts`, `layout/share.ts` | `header/` |
| `layout/iframe.ts`, `maybeDisableFullScreenIcon()` | `header/fullScreen.ts`, `hideFullScreenUnlessEmbedded()` |
| `map-layers/ParkingLotLoader.ts`, `map-layers/styles.ts` | `map/` |
| `map-layers/citiesLayer.ts`, `createCitiesLayer()`, `STYLES.cities` | `map/cityBoundaries.ts`, `createCityBoundaries()`, `STYLES.cityBoundaries` |
| `layout/map.ts` | `map/createMap.ts` |
| `mapPosition.ts` | `map/position.ts` |
| `layout/address.ts` | `state/address.ts` |
| `city-ui/scorecard.ts`, `layout/icons.ts` | `scorecard.ts`, `icons.ts` |
| `extractCityIdFromUrl()` and `determineShareUrl()` in `model/cityId.ts` | `model/cityUrl.ts`, and their tests |

Update the paths in `.claude/rules/writing-for-visitors.md`, the README and the comment in `_header.scss`.

## PR 6: Split the browser tests by subject

Each subject gets one file in an app's `tests/`, which holds both its unit and its browser tests. `integration.test.ts` goes
away.

| File in `primary` | Browser tests it gets |
| --- | --- |
| `cityPicker.test.ts` | all about the list of cities and its search |
| `scorecard.test.ts` | the score card of a chosen city, and its details staying open |
| `layersMenu.test.ts` | both on a small touchscreen |
| `share.test.ts` | the three about copying the link |
| `address.test.ts` | the two about opening a link, and the two about the address bar |
| `position.test.ts` | the three about clicking a boundary, and the city closest to the center. `dragMap()` goes here |
| `parkingLots.test.ts` | which lots load, and the message when they don't |

- **One way to open the map.** `loadMap()` and `openMap()` do the same job, so keep `openMap()`, which waits for the score card.
  Put it with `setZoom()` and `zoomOut()` in `packages/shared/tests/mapUtils.ts`.
- **Add `chooseCity(page, name)` and `expectCity(page, name)`** there. They replace 6 copies of the clicks and most of the 11
  uses of `.scorecard-title`. `getCurrentCity()` and `getAllCityPickerValues()` go away, since they read the page without waiting
  for it.
- “correctly load the city score card” formats every line again. Have it check the title and one detail, since
  `formatScorecard()` has unit tests. PR 10 then doesn't need to change it.
- **In `.claude/rules/tests.md`**, a browser test goes in the file of its subject, which is what stops one file from growing
  back.
- `ct`'s `integration.test.ts` becomes part of its `cityPicker.test.ts`.

## PR 7 (done): Split the scripts' shared code by subject

`base.ts` holds the arguments, reading files, the boundaries and the parking lots.

- **Split it** into `args.ts`, `cityId.ts`, `newShape.ts`, `cityBoundaries.ts` and `parkingLots.ts`. `readJson()` joins `writeJson()` in `formatJson.ts`,
  renamed to `json.ts`.
- **No more `addCity: boolean`.** PR 2 checks whether the city exists before anything is written, so both scripts can share:
  - `readNewShape(path)`, which checks that the file has one feature. That check is written twice today.
  - `setBoundary(boundaries, cityId, shape)`, which is pure, and returns the boundaries in order with this one added or
    replaced.
  - `createParkingLots(cityId, shape)`, also pure. Every file of parking lots holds only its ID and its shape, so an update
    writes the same as an addition.
  - `add-city` reads both new shapes before it writes, so the order of its writes no longer matters.
- **Tests call the pure functions**, and so no longer rewrite `tests/data/`. Delete the files there that were only for that, and
  the warning in `AGENTS.md`.
- **`parseCityIdFromJson()` and `createNewCityId()` become one `createCityId()` in the scripts**, with their tests and
  `lodash-es`. Only `add-city` needs it.
- `runScript()` drops its check for a test environment, since no test imports a script that calls it.
- In `dataFolder.test.ts`, check the order with `compareIds()`, which is what writes it. Its first test names a file that no
  longer exists, and one in `base.test.ts` says “exactly 1 argument” for two.
- In the README, the prerequisite is Node.js, not NPM.

## PR 8: Split the benchmark and port its comparison

- `benchmark.ts` keeps the arguments and the order of the steps. `benchmark/measure.ts` gets what runs in the browser, and
  `benchmark/report.ts` the statistics, the tasks and the printing.
- `compare-benchmarks.py` becomes `compare-benchmarks.ts`, run as `pnpm -F scripts compare-benchmarks <before> <after>`. It
  shares the type of the JSON and the formatting of times and sizes.
- Shorten the comments, which explain some things twice.
- Before deleting the Python, run both on the same two results, and check that they print the same numbers. Update the README.

## PR 9: Write each link and description once

- **Draw the arrow of an external link in CSS**, with `::after` and `mask`, from a file in `assets/images/`. This removes 30
  copies of the SVG, along with `icons.ts`, whose only use in TypeScript is this arrow. The README's part on icons gets shorter.
  In a trial, only the acknowledgments looked different: an arrow that starts a line moves right by its margin. Expect new
  images for the About popup and the open score card. Biome asks for a `<title>` in the SVG file.
- **Move the `<head>` tags about the page to a shared file**, with a title, a description and an image from each app. Parse the
  built pages before and after, and check that the tags are the same.
- **Keep the full-screen button in one file.** `share.ts` sets its link, and `fullScreen.ts` hides it. With both in
  `fullScreen.ts`, the header no longer needs `fullscreenUrl`, since the link is set before the button shows. Check that Biome
  accepts a link without `href`.

## PR 10: Store score card numbers as numbers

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
  goes away, because the typechecker now checks that.
- **`contribution` becomes `maintainerEmail`**, which is what it holds.
- `CommonCityStats` goes away, and `formatReformLine()` moves to `primary`, with its test.
- Convert the files with a throwaway script. Check that each formatted number equals the old text, including New York's 0.4%. No
  screenshot changes.
- `add-city` keeps its “FILL ME IN” text in every field, so its entry has the type `Record<keyof CityStats, string>`. Its
  example for `cityType`, “Core City”, is wrong: the data has `core`, `principal` and `suburb`.
- In `dataFolder.test.ts`, the formats become ranges, such as 0 to 100 for a percentage, and `cityType` is checked too.
- The README says to write numbers without commas or “%”.

## PR 11: Look up cities in a `Map`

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

## PR 12: Separate loading parking lots from choosing the city

`setCityByMapPosition()` also loads the parking lots in view.

- Split it into one function for each, both on `moveend`.
- Extract `findCentralCity()`, which takes the center and the cities in view, and returns the closest or `null`. Unit tests: the
  closest wins, a distance of 0 counts as the closest, and no cities gives `null`. Today's loop treats 0 as no distance at all.
- Name the zoom below which a click on a boundary is ignored. It is a bare `7` today, next to the named `MIN_ZOOM_TO_LOAD_LOTS`.

## Verification

For each PR, `pnpm lint && pnpm check && pnpm test`. Also:

- PRs 3, 4, 5, 9, 10, 11 and 12: build both apps, and run `test-dist` and `pnpm screenshots` for each. Only PR 9 changes an
  image.
- PRs 2, 7 and 10: run `add-city`, `update-lots` and `update-city-boundaries` on a real city, look at `git diff`, and restore
  the files.
- PRs 11 and 12: open both maps. Choose a city, click a boundary, pan to another city, and zoom out.
