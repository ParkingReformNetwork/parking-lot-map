# AGENTS.md

## Project Overview

This is the **Parking Lot Map**, an interactive web application for the Parking Reform Network. Using Leaflet, it displays downtowns with overlays of parking. The map shows one city at a time, including a permanent scorecard.

## Tech Stack

- **No frameworks** — vanilla TypeScript for simplicity (not React, Svelte, or Vue)
- **Bundler**: Parcel 2
- **Language**: TypeScript (strict)
- **Styling**: Sass with theme folder
- **UI components**: Leaflet, Choices.js
- **State management**: Reactive stream with custom `Observable` class in packages/shared/src/js/state/Observable.ts
- **Data**: GeoJSON files stored in packages/primary/data and packages/ct/data
- **Testing**: Playwright
- **Code quality**: Biome, TypeScript compiler

## Key Files & Directories

The repository is organized as a monorepo:

- `packages/shared/`: the core functionality for the map
- `packages/primary/`: the map at https://parkingreform.org/parking-lot-map/
- `packages/ct/`: the map at https://parkingreform.org/ct-parking-lots/ (CT == Connecticut)
- `packages/scripts/`: scripts to help with adding and updatings data

Some particularly important folders and files:

- `packages/shared/src/css/`: stylesheets (Sass)

* `packages/shared/src/js/bootstrap.ts` — App initialization
* `packages/shared/src/js/layout/` — UI components (icons, popups, headers, the map)
* `packages/shared/src/js/map-layers/` — Loading the city overlays
* `packages/shared/src/js/model/` — The core data types
* `packages/shared/src/js/state/` — State management and the Observable type
* `packages/shared/src/js/city-ui/` — The Choices.js dropdown and the scorecard

## Development Workflow

### Code quality

- **Format code**: `pnpm fmt` — Biome, plus `pnpm -F scripts fmt-geojson` for the `.geojson` data files, which Biome's CLI skips
- **Fix issues**: `pnpm fix` — Auto-fix linting and format issues
- **Lint**: `pnpm lint` — Biome + format checks, including GeoJSON formatting
- **Type check**: `pnpm check`
- **Test**: `pnpm test` — Playwright tests (see Testing section below for concurrency caveats)

All PRs require passing lint, type checks, and tests.

### Testing

- Playwright tests start the server. If there are issues starting the server, try `rm -rf .parcel-cache` and retry
- Note that packages/primary/tests has more tests than packages/ct/tests because we don't want to duplicate tests for the common functionality.
- The `primary` and `ct` packages both serve on the same port, so their tests can't run concurrently. Either run the top-level `pnpm test` (which forces `--workspace-concurrency 1`), or scope to one package at a time with `pnpm -F <pkg> test`. Don't run `npx playwright test` or `pnpm -r test` directly across the whole workspace, since that allows both packages to run at once.
- `pnpm test` runs the development server, but CI tests the production builds, which can behave differently. So check a change to styles or dependencies on a production build too: `pnpm -F primary build`, then `pnpm -F primary test-dist`, and the same for `ct`. Look at the page as well, with `pnpm -F primary serve-dist`.

### Plans

- `.claude/plans/` holds one plan per multi-step change that isn't finished, named for its feature. `ls` it before starting a change, and read a plan only when its name covers the work. Where the code has moved on from a plan, the code wins.
- A PR that does a step of a plan also updates the plan. Run `/plan-advance` before opening it.

## Styling

- Sass stylesheets in `packages/shared/src/css/`
- Use Sass variables and mixins from the theme
- Keep media queries organized for mobile-first design

## Performance matters

The app has to be careful to have a fast user experience. When relevant, we should think about things like caching and lazy loading.
