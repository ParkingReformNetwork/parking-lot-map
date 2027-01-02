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
  that may be stored costs 2,000 credits, and the map itself needs them. Also screenshots of our map, which Stadia's terms ban, and a
  picture without streets, because nobody can tell which city it is, and New York at 0.4% is almost blank.*
- **Connecticut's pictures have no streets**, only the boundary and the lots, on light gray outside the district. Its map has fewer
  visitors, and its 190 districts would be most of what we ask of a server that others share. The districts are small, so their lots fill
  the picture well enough.
- **The streets are files in `packages/primary/data/streets/`, one for each city**, which `packages/scripts/src/streets.ts` writes. Then
  drawing needs no network, no key and no outside service, and gives the same picture each time. Each has one feature for the water, and
  one for each of three widths of street.
- **A file covers a 4:3 frame around the city**, its `bbox`, which the city fills to at most 80% of the width and height. A picture that
  shows more than that needs all of them again.
- **The ODbL covers the streets, and the pictures that have them must credit OpenStreetMap.** The README has the license.
- **The pictures themselves aren't committed.** Each is about 110 KB, and would be added again with every change to a city. All 298 take
  about 30 seconds to draw, so the staging deploy draws them each time.
- **Playwright draws them**, since it is already a dev dependency and the staging deploy already installs its browser.
- **Each city gets a page at `/parking-lot-map/newark-nj/`**, and `ct` the same. It is the app's built `index.html` with its own title,
  description, image and address. *Rejected: a small page that redirects to `#city=`, because the address bar will show the city's page,
  so a reload has to open the map there.*
- **The address bar shows the city's page too**, since people copy that, and not only the link button's.
- **Old links keep working**, since they are in articles and embeds.

## PR 1: Build a page for each city, with its picture

- A script draws a 1200×630 JPEG for each city of an app, in our font and with the logo. With streets, it writes “© OpenStreetMap” in the
  corner, as the license asks. The colors are those of the map.
- A Vite plugin in `viteConfig.ts` writes `<city>/index.html` for each city from the built page. Links to `./assets/` become `../assets/`.
- `og:url` must be the city's own address. Some sites read the tags of the page it names instead of the page that was posted.
- `extractCityIdFromUrl()` also reads the city from the path. The `#` wins when there are both.
- The start page gets a new picture too, without words over the map.
- The staging deploy draws the pictures after the build and before it copies the files. The production deploy copies from staging, and
  needs no change. This is a change to a workflow, which is part of this task.
- Nothing links to the pages yet, so look through the pictures on staging before PR 2. Look for the smallest and the largest percentage,
  0.4% and 49%, the longest names of both apps, and the district with two parts.
- Tests: a city's address opens that city, in the development server too. In `test-dist` only, its page names its own picture.

## PR 2: Share the city's page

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
