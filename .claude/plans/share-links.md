# Links that always match the city on screen

## Context

Visitors share a city with the link button in the header, or by copying the address bar. Each can go wrong:

- **In an embedded map, the button shows a tick although nothing was copied.** Browsers block `navigator.clipboard` in another
  site's iframe unless the iframe allows it, and the embed code in our own FAQ doesn't. `share.ts` logs the error and shows
  the tick anyway.
- **The address bar goes stale.** Open `#city=tucson-az`, choose Anchorage, and the address still says Tucson. Reloading or
  copying it gives Tucson.
- **Editing the address does nothing.** With the map open, changing `#city=` or following a link to another city is ignored until
  a reload.

## Decisions

- **The tick appears only after a copy that worked.**
- **When the clipboard is blocked, copy through a hidden text box and `document.execCommand("copy")`.** It is deprecated, but it
  worked in another site's iframe in Chromium, and it is the only way for the embeds that already exist.
  *Rejected: only adding `allow="clipboard-write"` to the FAQ's code, because nobody will go back and edit an old embed.*
- **The address follows the city through `history.replaceState`.** *Rejected: `pushState`, because panning changes the city too, so
  the Back button would step through every city passed.*
- **A first visit keeps a clean address.** It is written only once the city changes. That also keeps `#lots-toggle`, which
  `ParkingLotLoader.ts` reads at the start.

## PR 1: Copy the link in embedded maps too

- `copyToClipboard` tries `navigator.clipboard`, then the text box, and returns whether either worked.
- A screen reader hears “Link copied” or “Couldn't copy the link”. Today it hears nothing.
- The FAQ's embed code, in `about-popup-embed.html`, gains `allow="clipboard-write"`.
- Test: a page on `localhost` embeds the map from `127.0.0.1`, which counts as another site. The button copies the link. With both
  ways blocked, no tick appears.

## PR 2: The address bar follows the city

- `share.ts` updates the address whenever the city changes, except for the first city.
- A `hashchange` listener sets the city and moves the map. An unknown city is ignored.
- **Open:** Google Analytics can count a change of address as a page view. Check that setting on the property first, or a visitor
  panning across California will look like ten visits.
- Tests: choosing a city and reloading keeps it, and editing the address moves the map. “loading from a share link works” stays.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
- In Safari, copy a link from a page that embeds the map with the FAQ's old code. Only Chromium has been tried.
