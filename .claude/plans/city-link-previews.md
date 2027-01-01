# Give each city its own link preview

## Context

A link to the map shows the same picture everywhere it is posted: a 2023 banner of Columbus, whose words cover the map. The map is meant
to spread, and a post about Newark should show Newark.

Sites that make previews don't run scripts, and never see what follows the `#`. So `#city=newark-nj` can't have a preview of its own,
and each city needs a page at a real address.

The prototype shows the picture under “When someone posts a link to a city”, as “Streets, like the map”:
https://claude.ai/artifact/98ezAfZFCdrMsByhb91g1e (private to Eric).

## Decisions

- **The picture looks like the map after `map-redesign.md`**: the city's name, a large red percentage, the lots, a gray boundary, and faded
  streets around it. *Rejected: dark buildings beside the red lots. It is the most striking picture, but it promises something that the
  map doesn't show. If the map gets buildings, the picture can follow.*
- **We draw the streets ourselves, from OpenStreetMap's data**, which is free. *Rejected: pictures of Stadia Maps' tiles, because each one
  that may be stored costs 2,000 credits. All 298 would use 60% of a month of its cheapest plan, which the map itself needs.*
- **The streets are files in `packages/*/data/`, one for each city**, like the parking lots. Then drawing needs no network, no key and no
  outside service, and gives the same picture each time. By three samples, all of them are about 17 MB, and 4 MB zipped.
- **The pictures themselves aren't committed.** Each is about 110 KB, and would be added again with every change to a city. All 298 take
  about 30 seconds to draw, so the staging deploy draws them each time.
- **Playwright draws them**, since it is already a dev dependency and the staging deploy already installs its browser.
- **Each city gets a page at `/parking-lot-map/newark-nj/`**, and `ct` the same. It is the app's built `index.html` with its own title,
  description, image and address. *Rejected: a small page that redirects to `#city=`, because the address bar will show the city's page,
  so a reload has to open the map there.*
- **The address bar shows the city's page too**, since people copy that, and not only the link button's.
- **Old links keep working**, since they are in articles and embeds.

## PR 1: Save each city's streets

- A script in `packages/scripts/` gets the streets and the water around a city from the Overpass API, and saves them in `data/streets/`.
  `add-city` and `update-city-boundaries` run it too, since the area depends on the boundary.
- It saves only the shapes, in three widths of street, with 5 decimals. It leaves out tunnels, and points that barely bend a line.
- Overpass is a free service that others share. Ask for one city at a time, say what the script is with a `User-Agent`, and try again
  after a pause. In a trial, one of four requests failed and worked the second time. Save after each city, so that a second run continues
  where the first stopped.
- OpenStreetMap's license, the ODbL, covers these files, not our MIT license. Say so in the README.
- Tests: the unit that turns an answer into shapes, with a tunnel, a street that leaves the area, and a lake made of several lines. In
  `dataFolder.test.ts`, every city has its streets.

## PR 2: Build a page for each city, with its picture

- A script draws a 1200×630 JPEG for each city of an app, in our font and with the logo. It writes “© OpenStreetMap” in the corner, as the
  license asks. The colors are those of the map.
- A Vite plugin in `viteConfig.ts` writes `<city>/index.html` for each city from the built page. Links to `./assets/` become `../assets/`.
- `og:url` must be the city's own address. Some sites read the tags of the page it names instead of the page that was posted.
- `extractCityIdFromUrl()` also reads the city from the path. The `#` wins when there are both.
- The start page gets a new picture too, without words over the map.
- The staging deploy draws the pictures after the build and before it copies the files. The production deploy copies from staging, and
  needs no change. This is a change to a workflow, which is part of this task.
- Nothing links to the pages yet, so look through the pictures on staging before PR 3. Look for the smallest and the largest percentage,
  0.4% and 49%, the longest names of both apps, and the district with two parts.
- Tests: a city's address opens that city, in the development server too. In `test-dist` only, its page names its own picture.

## PR 3: Share the city's page

- `determineShareUrl()` returns the city's page, whether the map was opened at its start page, at another city, or from an old link. The link
  button, the full-screen link, the address bar and “Reload the map” all use it already.
- The start page keeps its plain address until the visitor changes the city, as today. An old link becomes the new address as it opens, so
  that copying it gives the preview.
- The FAQ's example for embeds uses the new address.
- Tests: the unit tests get the new address, and the old one stays covered. In `address.test.ts`, choosing a city and reloading keeps it,
  now at its own address, and its parking lots load.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
- On staging, open a city's page, change the city, and reload. The server must answer each address, rather than pass it on to WordPress.
- After the production deploy, post a city's link in Slack, and try it in Facebook's Sharing Debugger.
