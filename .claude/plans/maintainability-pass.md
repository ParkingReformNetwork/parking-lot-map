# Maintainability pass over all the code

## Context

This is the first pass, so it surveyed all the code, on 2027-01-01 at #406. The workflows, `vendor/bootstrap.css` and the agent
skills were only skimmed, and the GeoJSON was read only for its shape. The search of
the city picker, from #407, was not reviewed.

What the map does stays as it is. The problem that is left: one function both chooses the city and loads the parking lots, and
its rule for the closest city can only be tested in a browser.

## Decisions

- **Left alone:**
  - `ViewStateManager`, although it mostly passes calls on to `Observable`. `subscribeToCity()` reads well where it is used.
  - `data.ts` and `main.ts`, which are nearly the same in both apps. `import.meta.glob()` needs a literal path, so each app
    needs its own, and little is in them.
  - Unused variables in `css/theme/`. They cost nothing, and removing them makes it harder to compare with the reform map.
  - `vendor/bootstrap.css`, which overlaps with `_resets.scss`. Merging them means checking every rule in every browser.
  - `viteConfig.ts`. It holds four subjects, but each is short, and they are read together.
- *Rejected: the compiler's `noUncheckedIndexedAccess`. It gives 39 errors today, 17 of them in the benchmark. None
  could hide a missing city, since cities are looked up in a `Map`.*
- **For `/test-rigor`, not this pass**: the browser tests of both apps, where `ct` repeats two of `primary`'s.

## PR 1: Separate loading parking lots from choosing the city

`setCityByMapPosition()` also loads the parking lots in view.

- Split it into one function for each, both on `moveend`.
- Extract `findCentralCity()`, which takes the center and the cities in view, and returns the closest or `null`. Unit tests: the
  closest wins, a distance of 0 counts as the closest, and no cities gives `null`. Today's loop treats 0 as no distance at all.
- Name the zoom below which a click on a boundary is ignored. It is a bare `7` today, next to the named `MIN_ZOOM_TO_LOAD_LOTS`.

## Verification

- `pnpm lint && pnpm check && pnpm test`.
- Build both apps, and run `test-dist` and `pnpm screenshots` for each. No image changes.
- Open both maps. Choose a city, click a boundary, pan to another city, and zoom out.
