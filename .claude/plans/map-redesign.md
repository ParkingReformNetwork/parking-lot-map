# Redesign the map page

## Context

A UI review on 2027-01-01, at phone, embed and desktop sizes. The page should keep the red parking lots as its highlight, work on
a phone and in a 525px-tall embed, and still make sense as a screenshot on social media.

An interactive prototype of what was chosen is at https://claude.ai/artifact/98ezAfZFCdrMsByhb91g1e (private to Eric). Its switches show the
rejected options too, and its source has CSS to start from.

What gets in the way today:

- **The one striking fact is body text.** The brightest text on the page is the title, which repeats the city picker.
- **Nothing says what red means**, and the boundary is a second, thicker red.

## Decisions

- **Red means parking, and nothing else.** The percentage is large and in the lots' red, and the boundary turns dark gray. *Rejected:
  a small red square in the score card as a key, because the red number already makes the link.*
- **The streets outside the city fade**, since the percentage doesn't count them.
- **Zoomed out, the cities stay red and nothing fades.** In a trial, gray boundaries were hard to find on a map of the US or of
  Connecticut. On every screen from 335×525 up, every city is shown closer than zoom 12, so the new look starts there.
- **The header bar goes, and its contents move into the score card**, where the picker is also the title. That gives the map 68px of
  height, and the city's name shows once. *Rejected: a picker and buttons that float on the map, because the name shows twice and
  small screens lose more map.*
- **The picker has a border, so that it looks like a field.** *Rejected: the bare name with an arrow, which is easy to miss, and a
  “Change” link, which adds a line under long names.*
- **“parkingreform.org” replaces “Parking Reform Network” in the footer**, so that a screenshot says where it came from without
  covering more map. *Rejected: the address under the logo, for the space it takes.*
- **A chosen city stays clear of the score card and the footer.** `map/freeArea.ts` measures `.scorecard-container` down to the bottom of
  its `<summary>`, so a change to the card keeps both. The card has to show the new city before the map moves. The middle of that free
  area, not of the map, decides which city is chosen and where the zoom buttons zoom.
- **Leaflet and the map of the whole country stay.** *Rejected: a page for one city at a time without them, because visitors would lose the
  street names, the satellite images, and the way to the next city.*
- **No new dependency**, and no change to the map's tiles.
- The Parking Reform Map shares `css/theme/`, so add to it, but don't remove what this page stops using.

## PR 1: Fade the streets outside the city

- Add one polygon that covers the world, with a hole for each boundary, filled with white at 60%. It isn't interactive, and lies
  under the parking lots. One district has two parts, so make a hole of each.
- Boundaries are dark gray and 3px wide at zoom 12 and closer. Further out, they are red as today, and the polygon is hidden.
  One class on the map, set on `zoomend`, lets the CSS do both.
- In a trial, moving the map stayed at 60 frames a second with Connecticut's 190 districts, and white also worked on the satellite
  images.
- Test: the class is there for a chosen city, and gone after zooming out.
- The screenshots have no tiles, so they don't show the fade. Look at both base layers by hand.

## PR 2: Make the percentage the score card's headline

- The card reads “Atlanta, GA”, then a large “26%” beside “of the central city is parking lots and garages”. This also ends the line
  break in “off-street”, and says what the map shows: it leaves out underground parking.
- Keep “Parking lots in” in the `<h1>` for screen readers, with `sr-only`. `expectCity()` and the benchmark keep working.
- The number and its sentence stay one paragraph, so that the live region reads them together.
- The red needs a contrast of 4.5 to 1 on white. `#d90000` has 5.3, where the lots' own red on the map has less than 3.
- “Additional details” becomes “Details”.
- `formatHeader()` returns the percentage and the rest of the sentence separately. Update its tests.

## PR 3: Lay the score card's details out in rows

- Replace `listEntries`, which is HTML, with rows of a label, a value and an optional link. Show them in a `<dl>`, with the values on the
  right.
- The parking score comes first, as “73 of 100” over a gray bar whose ends say “Less parking” and “More parking”.
  That replaces “(lower is better)”. The bar is hidden from screen readers, which get the number. A city without a score has no bar.
- “Email data maintainer” stays a link, under the rows.
- Connecticut's county loses the word “County” from its value, since the label says it.
- Update the unit tests of both `formatScorecard()`s.

## PR 4: Move the header into the score card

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

## PR 5: Name the code after the new layout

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

- **Open:** the About popup's closed answers were never checked with find in page. Chrome and Firefox should open them, and Safari only
  partly supports that, so see what it does.
- For each PR, `pnpm lint && pnpm check && pnpm test`. Then build both apps, and run `test-dist` and `pnpm screenshots:update` for each.
- Open both maps at 335×600, 375×525, 390×844, 1200×675 and 1440×900. Try Atlanta, Newark, Connecticut's “Manchester - Lower Main”, which
  is tall and has a long name, and a community map, which has a warning in its card.
- Shrink a 1200×675 screenshot to 360px, the width of a post on a phone. The city's shape, the lots and the percentage are still clear.
