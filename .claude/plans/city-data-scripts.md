# Catch mistakes when city data is updated

## Context

Most changes to this repo are city data, made with `packages/scripts`. The map has no other check on that data than its tests.

- **Updating a city can write a broken shape.** `updateCoordinates` and `updateParkingLots` replace a city's coordinates but keep its
  old geometry type. Updating a `Polygon` with a `MultiPolygon` export wrote MultiPolygon coordinates labeled `Polygon`. The boundaries
  are at risk, since 296 are polygons and 2 are multipolygons. All the parking lots are multipolygons.
- **The test for updating lots tests adding.** “update city lots” passes `true` for `addCity`, so nothing covers the update.
- **Two instructions are out of date.** The error for an unknown city says to use `--add`, which is now `add-city`. The README
  says to run `npm start`, which doesn't exist at the root.

## PR 1: Updates keep the right shape

- Both functions replace the whole geometry, not only its coordinates.
- Correct the error message and the README.
- Tests: updating a polygon with a multipolygon changes the type, and “update city lots” really updates.

## Verification

- `pnpm lint && pnpm check && pnpm test`.
- Run `update-city-boundaries` with a real export, and look at the city on the map.
