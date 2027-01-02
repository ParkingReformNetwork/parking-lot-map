# Redesign the map page

**Order**: PRs 1 and 2 in parallel, then PRs 3 to 8 in sequence.

## Context

A UI review on 2027-01-01, at phone, embed and desktop sizes. The page should keep the red parking lots as its highlight, work on
a phone and in a 525px-tall embed, and still make sense as a screenshot on social media.

An interactive prototype of what was chosen is at https://claude.ai/artifact/98ezAfZFCdrMsByhb91g1e (private to Eric). Its switches show the
rejected options too, and its source has CSS to start from.

What gets in the way today:

- **The score card hides the city.** At 375×525, the height that the FAQ recommends, it covers more than 10% of the city for 24 of
  108 cities and 64 of 190 districts.
- **Cities are cut off.** `snapToCity()` fits the city to the whole map, then moves it down by 40px. At 1200×675, 18 of 108 cities run
  off the bottom, including Atlanta, the default.
- **A tap throws the visitor back out.** Zoom in on a city and tap the map, and it returns to the whole city.
- **The one striking fact is body text.** The brightest text on the page is the title, which repeats the city picker.
- **Nothing says what red means**, and the boundary is a second, thicker red.
- **The About popup is long**: 5 screens on a phone, and 8 at 335×600. Its close button scrolls away.

## Decisions

- **Red means parking, and nothing else.** The percentage is large and in the lots' red, and the boundary turns dark gray. *Rejected:
  a small red square in the score card as a key, because the red number already makes the link.*
- **The streets outside the city fade**, since the percentage doesn't count them.
- **Zoomed out, the cities stay red and nothing fades.** In a trial, gray boundaries were hard to find on a map of the US or of
  Connecticut. Every city fits at zoom 13 or closer on every screen from 335×525 up, so the new look starts at 12.
- **The header bar goes, and its contents move into the score card**, where the picker is also the title. That gives the map 68px of
  height, and the city's name shows once. *Rejected: a picker and buttons that float on the map, because the name shows twice and
  small screens lose more map.*
- **The picker has a border, so that it looks like a field.** *Rejected: the bare name with an arrow, which is easy to miss, and a
  “Change” link, which adds a line under long names.*
- **“parkingreform.org” replaces “Parking Reform Network” in the footer**, so that a screenshot says where it came from without
  covering more map. *Rejected: the address under the logo, for the space it takes.*
- **The FAQ's questions are all closed at first**, and several can be open at once. Then they all fit on a phone's screen.
- **The map may stop at quarter zoom levels.** With whole levels, a city that doesn't quite fit is drawn at half its size. With
  quarters, all of it shows, and the typical city is also about 19% larger on a phone than today.
- **Leaflet and the map of the whole country stay.** *Rejected: a page for one city at a time without them, because visitors would lose the
  street names, the satellite images, and the way to the next city.*
- **No new dependency**, and no change to the map's tiles.
- The Parking Reform Map shares `css/theme/`, so add to it, but don't remove what this page stops using.

## PR 1 (done): Keep the zoom when a visitor taps the city they are in

- In `setCityOnBoundaryClick()`, do nothing when the city is already chosen and the map is at least as close as the whole city needs.
  Tapping another city, or the same one from further out, works as today.
- Test in `map/position.test.ts`: after zooming in, a click on the boundary keeps the zoom. “shows the city as on the first load” stays,
  and covers the click from further out.
- For PR 3: the click compares the zoom with `getBoundsZoom()` of the whole map. Once `snapToCity()` keeps clear of the score card, both
  have to use the same zoom, or a tap just after zooming in could still move the map.

## PR 2 (done): Turn the FAQ into accordions

- Each question becomes a `<details>` with its question in the `<summary>`, in both apps and in the shared answers of
  `packages/shared/src/html/`. The chevron is the score card's. Rows are at least 44px tall.
- The acknowledgments and the copyright line become a last question, “Who made this map?”.
- The links move to the end, without their heading. The logo still leads to the donation page.
- The title and the close button stay in view while the answers scroll. On every screen, the popup may take up nearly all of the
  height, in place of 70%. It starts at the top of the page rather than in the center, so that a question stays under the mouse when
  it opens.
- No new test, since `<details>` is the browser's. `about.png` shows one question open, so that one image has both looks. Update
  `.claude/rules/writing-for-visitors.md` if anything there no longer matches.
- **Open:** not checked yet. By hand: Chrome's and Firefox's find in page opens a closed answer. Safari only partly supports that, so see what it does.

## PR 3: Show the whole city, clear of the score card

- Set `zoomSnap: 0.25`, and keep `zoomDelta` at 1 so that the zoom buttons still move a whole level.
- `snapToCity()` tries two free areas, left of the score card and below it, and uses the one where the city is larger.
  A pure function takes the sizes of the map, the card and the footer, and returns the padding of both.
  Then `getBoundsZoom()` compares them, and `fitBounds()` moves the map once, as the comment there asks.
- **Measure the card as if its details were closed**, up to the bottom of its `<summary>`. They stay open from one city to the next, and
  would leave almost no room on a phone.
- `subscribeScorecard()` already runs before `subscribeSnapToCity()`, so the card has the new city's height by then. Say so where
  `bootstrap.ts` calls them, since the order now matters.
- Tests: the padding as a unit, for a wide map, a narrow one, and one too narrow for any room beside the card. In the browser, Newark at
  375×525 and Atlanta at 1200×675 are inside the map and clear of the card.
- By hand: the mouse wheel and pinching, which now also stop at quarter levels. Between levels, up to twice as many tiles load, so run
  the benchmark before and after.

## PR 4: Fade the streets outside the city

- Add one polygon that covers the world, with a hole for each boundary, filled with white at 60%. It isn't interactive, and lies
  under the parking lots. One district has two parts, so make a hole of each.
- Boundaries are dark gray and 3px wide at zoom 12 and closer. Further out, they are red as today, and the polygon is hidden.
  One class on the map, set on `zoomend`, lets the CSS do both.
- In a trial, moving the map stayed at 60 frames a second with Connecticut's 190 districts, and white also worked on the satellite
  images.
- Test: the class is there for a chosen city, and gone after zooming out.
- The screenshots have no tiles, so they don't show the fade. Look at both base layers by hand.

## PR 5: Make the percentage the score card's headline

- The card reads “Atlanta, GA”, then a large “26%” beside “of the central city is parking lots and garages”. This also ends the line
  break in “off-street”, and says what the map shows: it leaves out underground parking.
- Keep “Parking lots in” in the `<h1>` for screen readers, with `sr-only`. `expectCity()` and the benchmark keep working.
- The number and its sentence stay one paragraph, so that the live region reads them together.
- The red needs a contrast of 4.5 to 1 on white. `#d90000` has 5.3, where the lots' own red on the map has less than 3.
- “Additional details” becomes “Details”.
- `formatHeader()` returns the percentage and the rest of the sentence separately. Update its tests.

## PR 6: Lay the score card's details out in rows

- Replace `listEntries`, which is HTML, with rows of a label, a value and an optional link. Show them in a `<dl>`, with the values on the
  right.
- The parking score comes first, as “73 of 100” over a gray bar whose ends say “Less parking” and “More parking”.
  That replaces “(lower is better)”. The bar is hidden from screen readers, which get the number. A city without a score has no bar.
- “Email data maintainer” stays a link, under the rows.
- Connecticut's county loses the word “County” from its value, since the label says it.
- Update the unit tests of both `formatScorecard()`s.

## PR 7: Move the header into the score card

- `header.html` goes away. The picker, the About button, the link button and the full-screen link form the first row of
  `scorecard.html`. The `<h1>` becomes `sr-only` as a whole.
- **The picker**: a 1px border, and the city's name in semibold, 16px on small screens and 18px on others. A long name wraps, where today
  it is cut off. Its list is as wide as the card. `ct`'s `overrides.scss` only sets the picker's width, so it goes away.
- **The card** is 300px wide, or whatever the map's controls leave on a narrower screen. Every button stays at least 44px. At 335px, that
  leaves about 160px for the picker. Every name fits there at 16px, in up to two lines on the main map, and three for 9 of
  Connecticut's. At 18px, three names there have a word that is too wide.
- From 480px, an embed also has the full-screen link, so check that the picker still has room.
- The offsets in `_controls.scss` and `_scorecard.scss` no longer need `$header-height`. Check the order in `_zindex.scss`: the open list
  covers the rest of the card.
- The footer's prefix becomes “parkingreform.org”, and leads to that address rather than to the donation page.
- Expect every screenshot but the About popup and the layers menu to change.
- By hand, on an iPhone: the list opens, the keyboard doesn't zoom the page, and the card isn't under the notch in landscape.

## PR 8: Name the code after the new layout

- `packages/shared/src/js/header/`, `primary`'s `tests/header/`, `_header.scss` and the `header-` classes name a part of the page that is
  gone. Move them in with the score card, with no other change.

## Later: light gray buildings

**Open:** should the map show the buildings inside each city, in light gray? They show what stands beside the parking, and planners often
draw cities this way. Judge it once the rest is live, and before the last PR deletes this plan. The prototype has a “Buildings” switch.

What a trial in the app showed:

- It works as one more Leaflet layer. The buildings of three cities were 9 to 20 KB compressed, and moving the map stayed at 60 frames a
  second.
- Dark buildings compete with the red and hide the street names, so only light gray is worth considering. With
  `mix-blend-mode: multiply`, the names stay readable.
- Many garages are buildings too. Without white under the lots, they turn a darker red than the rest.
- The shapes come from OpenStreetMap, which has some buildings twice. Drawn as one shape, the two copies cancel each other out.
- They would be a second set of data to keep current for every city. `city-link-previews.md` adds a script that gets streets from the same
  place.

## Verification

- For each PR, `pnpm lint && pnpm check && pnpm test`. Then build both apps, and run `test-dist` and `pnpm screenshots:update` for each.
- Open both maps at 335×600, 375×525, 390×844, 1200×675 and 1440×900. Try Atlanta, Newark, Connecticut's “Manchester - Lower Main”, which
  is tall and has a long name, and a community map, which has a warning in its card.
- Shrink a 1200×675 screenshot to 360px, the width of a post on a phone. The city's shape, the lots and the percentage are still clear.
