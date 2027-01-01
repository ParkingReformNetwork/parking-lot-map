# The address bar always matches the city on screen

## Context

Visitors share a city with the link button in the header, or by copying the address bar. The button is right. The address bar
can go wrong:

- **The address bar goes stale.** Open `#city=tucson-az`, choose Anchorage, and the address still says Tucson. Reloading or
  copying it gives Tucson.
- **Editing the address does nothing.** With the map open, changing `#city=` or following a link to another city is ignored until
  a reload.

## Decisions

- **The address follows the city through `history.replaceState`.** *Rejected: `pushState`, because panning changes the city too, so
  the Back button would step through every city passed.*
- **A first visit keeps a clean address.** It is written only once the city changes. That also keeps `#lots-toggle`, which
  `ParkingLotLoader.ts` reads at the start.
- **Google Analytics doesn't count these changes as page views.** With our property's own `gtag.js`, changing the path sends a
  page view, but changing only what follows the `#` sends nothing.

## PR 1: The address bar follows the city

- `share.ts` updates the address whenever the city changes, except for the first city.
- A `hashchange` listener sets the city and moves the map. An unknown city is ignored.
- Tests: choosing a city and reloading keeps it, and editing the address moves the map. “loading from a share link works” stays.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
