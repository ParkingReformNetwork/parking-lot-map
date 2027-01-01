---
paths:
  - "packages/*/tests/**"
  - "packages/*/playwright.config.js"
  - "packages/shared/playwrightConfig.ts"
  - "screenshots/**"
---

# Tests

Every test runs in Playwright, whether or not it opens a page. `pnpm test` runs all but the screenshots.

## Which test owns a rule

**Each rule is tested once, by the cheapest test that can state it.** A test further out checks only
that the parts are connected: that a click reaches the module, and that its answer shows.

| What could break | Test | Where |
| --- | --- | --- |
| A rule: what is formatted, parsed or chosen | Unit, without a `page` | `tests/` of the package that holds the function |
| The connection: an action reaches the code, and the result shows | Browser | `integration.test.ts` of an app |
| The city data: what is sorted, and which files agree | Data | `packages/scripts/tests/dataFolder.test.ts` |
| How it looks | Screenshot, never a CSS class | `screenshots/` |
| What a script writes | Unit, on the files in `tests/data/` | `packages/scripts/tests/` |

- **Ask of each browser test**: if the module under it were certainly correct, could this test
  still fail? If not, it tests the module again.
- **What both apps share is tested in `primary`.** `ct` tests only what differs there.

## Writing a test

- **Browser tests run against both the development server and the production build** (`test-dist`),
  so don't depend on anything that only one of them does.
- **Wait for what the page shows**, never for a fixed time. `packages/shared/tests/integrationUtils.ts`
  has the helpers, and reaches Leaflet through `window.mapTestHandles`.
- **Prefer `toEqual` over `toMatchObject`**: a full equality check catches an unexpected field a
  partial match would silently let through.
- **Cover the edge cases the source code actually branches on**: empty, null and boundary
  inputs, and error paths, not just the happy path.
- **The top-level `describe` names the subject**, such as the exported function.
