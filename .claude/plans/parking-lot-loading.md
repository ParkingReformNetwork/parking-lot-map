# Load parking lots reliably, and only when they can be seen

**Order**: PRs 1 and 2 in parallel.

## Context

`ParkingLotLoader.ts` fetches a city's lots when the map reaches it. Two things go wrong:

- **One dropped request leaves a city empty until the page is reloaded**, and nothing says so. The visitor sees a boundary with
  no red in it, which reads as “no parking here”. #365 made the app survive this, but only logs it to the console.
- **Zooming out downloads every city.** `setCityByMapPosition` loads each city in view at any zoom. After zooming from
  Atlanta out to the whole country, 106 of the 108 cities had loaded, about 600 KB compressed, for lots smaller than a pixel.

## Decisions

- **A city that failed shows a message with a button that reloads the page.** *Rejected: trying again in place. With
  `failedCities` removed, a second visit to the city still made no request, in both Chromium and WebKit, because the failed
  `import()` is remembered. Getting around that means fetching the data some other way than a dynamic import, which is a lot
  for a rare failure.*
- **Lots load from zoom 11.** At 10, the median downtown is 16 pixels wide, or 9 in Connecticut, and its boundary line
  covers most of that. *Rejected: loading above 7, where clicking a boundary starts to work (`citiesLayer.ts`), because at 8
  and 9 the lots still can't be made out, and nearly all of Connecticut's 190 cities are in view.*
- **The current city always loads**, at any zoom, through `subscribeToCity`.

## PR 1: Say when a city's lots didn't load

- The score card shows “We couldn't load this city's parking lots.” and a “Reload” button, for the current city only.
- “Reload” comes back to the same city, through `determineShareUrl`.
- The score card is drawn again on each change of city, so the message has to come and go with the city.
- Test: with one city's file blocked, choosing that city shows the message, and choosing another hides it.

## PR 2 (done): Don't load lots that are too small to see

- `setCityByMapPosition` skips `load()` below zoom 11. It still changes the current city.
- Test: “map only loads parking lots that are in view and large enough to see”.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
- In the browser's network panel, zoom out from Atlanta to the whole country and back in on another city. Its lots appear.
