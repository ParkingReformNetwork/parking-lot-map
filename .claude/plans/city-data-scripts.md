# Catch mistakes when city data is updated

#370, which formats the GeoJSON, is open and touches the same scripts. Land or close it first.

## Context

Most changes to this repo are city data, made with `packages/scripts`. The map has no other check on that data than its tests.

- **Updating a city can write a broken shape.** `updateCoordinates` and `updateParkingLots` replace a city's coordinates but keep its
  old geometry type. Updating a `Polygon` with a `MultiPolygon` export wrote MultiPolygon coordinates labeled `Polygon`. The boundaries
  are at risk, since 296 are polygons and 2 are multipolygons. All the parking lots are multipolygons.
- **The test for updating lots tests adding.** “update city lots” passes `true` for `addCity`, so nothing covers the update.
- **`add-city` leaves “FILL ME IN” in the stats**, and no test notices if one stays.
- **Two instructions are out of date.** The error for an unknown city says to use `--add`, which is now `add-city`. The README
  says to run `npm start`, which doesn't exist at the root.

## Decisions

- **The check is a test in `dataFolder.test.ts`**, so CI runs it on every data change. *Rejected: a schema library, because a
  few patterns cover ten fields.*
- **A failure names the city and the field**, since whoever updates the data may not write code.

## PR 1: Updates keep the right shape

- Both functions replace the whole geometry, not only its coordinates.
- Correct the error message and the README.
- Tests: updating a polygon with a multipolygon changes the type, and “update city lots” really updates.

## PR 2: Check the score card values

- Check percentages (`26%`), populations (`498,715`), scores (a whole number or null), `reforms` (adopted, proposed, repealed or null),
  and that no value says “FILL ME IN”. All 298 entries pass today.
- A city with `reforms` also needs a `url`. Only East Palo Alto, CA fails, and its page on the reform map is
  `EastPaloAlto_CA.html`. Add the link.
- **Ask whoever maintains the data** about Fayetteville, AR. We list no reforms, but the reform map has an adopted one.

## Verification

- `pnpm lint && pnpm check && pnpm test`.
- Run `update-city-boundaries` with a real export, and look at the city on the map.
