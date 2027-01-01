# Give each city its own link preview

## Context

A link to the map shows the same picture everywhere it is posted: a 2023 banner of Columbus, whose words cover the map. The map is meant
to spread, and a post about Newark should show Newark.

Sites that make previews don't run scripts, and never see what follows the `#`. So `#city=newark-nj` can't have a preview of its own,
and each city needs a page at a real address.

The prototype draws such a picture under “When someone posts a link to a city”:
https://claude.ai/artifact/98ezAfZFCdrMsByhb91g1e (private to Eric).

### What Stadia Maps allows, read on 2027-01-01

Its `static_cacheable` endpoint is the one whose pictures may be stored ([terms](https://stadiamaps.com/terms-of-service/), section
30.3). Every paid plan includes it, and we have one. The numbers here are for the cheapest, Starter.

- **A picture costs 2,000 credits**, and the plan has 1,000,000 a month, which the map's own tiles also use. All 298 cities and
  districts cost 596,000, once. Past the limit, that is at most $18, and one more city is 6 cents.
- We may store the pictures and serve them from our own systems for as long as we pay for a plan.
- Using them in advertising needs another license.
- The `static` endpoint takes the same parameters for 20 credits, but its pictures may not be stored, so use it only while developing. In a
  trial, it drew our style, `stamen_toner_lite`, at zoom 14.6.

## Decisions

- **Each city gets a page at `/parking-lot-map/newark-nj/`**, and `ct` the same. It is the app's built `index.html` with its own title,
  description, image and address. *Rejected: a small page that redirects to `#city=`, because the address bar will show the city's page,
  so a reload has to open the map there.*
- **The address bar shows the city's page too**, since people copy that, and not only the link button's.
- **Old links keep working**, since they are in articles and embeds.
- **The picture has the streets**, and looks like the map after `map-redesign.md`: the name, a large red percentage, the lots, a gray
  boundary, and faded streets around it. *Rejected: only our own shapes on plain gray. It costs nothing and is still striking, but a
  reader can't tell that it is a real place.*
- **A picture is drawn once, and its file name has a hash of what it shows.** Drawing them all in each deploy would use up the plan in two
  deploys. A changed city gets a new name, which also makes other sites fetch it again.
- **The pictures are kept on our server, not in this repo**, which is public. The terms cover our own systems.
- **Playwright draws them**, since it is already a dev dependency and the staging deploy already installs its browser.
- **Open:** does Stadia Maps count a link preview as advertising? The terms allow promotion that mainly shows the customer's own app, which
  this does. A maintainer should ask before PR 2.
- **Open:** how many credits does the map use in a normal month? That is on Stadia's dashboard. If it is more than 400,000, draw the two
  maps in different months, or pay for the difference.

## PR 1: Draw a picture of a city

- A script in `packages/scripts/` takes an app and its cities, and writes a 1200×630 JPEG for each. In a trial, each was about 110 KB.
- It gets the streets from Stadia Maps, with the API key from the environment. Without a key it stops, and says where to get one. A flag
  chooses the 20-credit endpoint while developing.
- It draws the rest over them, in our font and with the logo. **The fade would also cover Stadia's own credit line**, so ask for the map
  without one (`manual_attribution`) and write the same credits in the picture, as the terms require.
- A pure function returns the file's name from everything that changes the picture: the stats, the shapes, and a version number for its
  design.
- Unit tests: the name changes with the percentage and with a parking lot, and not with the population. The zoom fits a wide and a tall
  city.
- Look at the smallest and the largest percentage, 0.4% and 49%, the longest names of both apps, and the district with two parts.

## PR 2: Draw the pictures in the staging deploy

- After the build, list the pictures already on the staging server, draw only those missing, and copy them with the rest. Staging's
  `rsync` doesn't delete, so they stay. The production deploy copies from staging, and needs no change.
- **Stop if more than 10 are missing**, unless the run was told to draw them all. Otherwise, a change to the design's version number would
  spend 596,000 credits without anyone noticing.
- If Stadia Maps doesn't answer, the deploy fails before it copies anything.
- This changes a workflow and needs a secret, so a maintainer adds the API key and starts the first run.
- No page uses the pictures until PR 3, so this is the time to look through them on staging.

## PR 3: Build a page for each city, and share it

- A Vite plugin in `viteConfig.ts` writes `<city>/index.html` for each city from the built page. Links to `./assets/` become `../assets/`.
  It names the city's picture, without needing the file.
- `og:url` must be the city's own address. Some sites read the tags of the page it names instead of the page that was posted.
- `extractCityIdFromUrl()` also reads the city from the path. The `#` wins when there are both.
- `determineShareUrl()` returns the city's page, whether the map was opened at its start page, at another city, or from an old link. The link
  button, the full-screen link, the address bar and “Reload the map” all use it already.
- The start page keeps its plain address until the visitor changes the city, as today. An old link becomes the new address as it opens, so
  that copying it gives the preview.
- Check that the development server also opens a city's address, and that lots still load after the address changes.
- The FAQ's example for embeds uses the new address.
- Tests: the unit tests of both functions get the new address, and the old one stays covered. In `address.test.ts`, choosing a city and
  reloading keeps it, now at its own address. In `test-dist` only, a city's page names its own picture.
- The start page gets a new picture too, without words over the map.

## Verification

- `pnpm lint && pnpm check && pnpm test`, then `test-dist` on a build of each app.
- On staging, open a city's page, change the city, and reload. The server must answer each address, rather than pass it on to WordPress.
- Deploy to staging twice. The second time draws no pictures.
- After the production deploy, post a city's link in Slack, and try it in Facebook's Sharing Debugger.
