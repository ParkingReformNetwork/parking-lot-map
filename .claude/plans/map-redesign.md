# Redesign the map page

## Context

A UI review on 2027-01-01, at phone, embed and desktop sizes. The page should keep the red parking lots as its highlight, work on a
phone and in a 525px-tall embed, and still make sense as a screenshot on social media.

The first steps are live: the large percentage, the faded streets, and the details that compare cities. Seen together, the score card
was too full, and moving the header's picker and buttons into it, as #434 did, made that worse. So the rest of the design was done
again.

**The prototype to build is “Final” in https://claude.ai/artifact/AzYWq1ufWJobw2eR4cMg5D** (private to Eric), for every size and state
below. Its source has the CSS to start from. “Round four” there is an older version, kept to compare.

PR #434 was closed without merging, but its branch `header-into-scorecard` has work to reuse. The PRs below say what.

## Decisions

### The map

- **Red means parking, and nothing else.** The boundary is dark gray, since the percentage is large and in the lots' red. *Rejected: a
  small red square in the score card as a key, because the red number already makes the link.*
- **The lots are solid, in the percentage's own red, without an outline.** See-through lots were a lighter red than the number, and the
  streets under them made them look dirty.
- **The background is Stadia's `alidade_smooth`, without its colors.** It draws streets in white and buildings in light gray, so the
  lots are all that stands out. It downloads about 25% more than `stamen_toner_lite`. *Rejected: fading the old background, because its
  wide gray streets still compete with the lots, and a layer of our own for the buildings, because these tiles have them.*
- **Street names are darker than Stadia draws them, and show over the lots.** People have to find their own street. It names about as
  many as the old background, but main streets and stations stand out less: in Newark, Broad Street has no name until the second tap on
  “+”, and Market Street is only “CR 510”.
- **On the satellite images, the lots stay see-through**, because the parked cars are how people check that a lot is one.
- **The streets outside the city fade**, since the percentage doesn't count them. `map/outsideCities.ts` draws the fade in a pane of its
  own, between the map's background and the parking lots. The satellite images fade too. *Rejected: satellite images without the fade,
  because the city is hard to pick out of a busy photo.*
- **Zoomed out, the cities stay red and nothing fades.** In a trial, gray boundaries were hard to find on a map of the US or of
  Connecticut. On every screen from 335×525 up, a chosen city is shown closer than zoom 12, so the fade starts there. Keep that true
  when the free area changes.
- **Leaflet and the map of the whole country stay.** *Rejected: a page for one city at a time without them, because visitors would lose
  the street names, the satellite images, and the way to the next city.*

### The buttons

- **The score card is only about the city.** Everything else is in one column on the left: zoom and layers, then About, the link button
  and full screen. Full screen is last because it shows only in embeds from 480px wide. *Rejected: buttons in the card, which fill it,
  and in two corners of the map, which splits them up.*
- **There is no header bar**, which gives the map 68px of height, and the city's name shows once. *Rejected: a thin bar with “Find a
  city”. It is the most obvious way to change city, but it makes the typical city 8 to 11% smaller in embeds than this design does.*
- **“Change city” is a button in the card, after “Details”.** Details is about the city that someone is reading about, and changing city
  leaves it. *Rejected: a magnifying glass alone, which can also mean “zoom in”, the bare name with an arrow, which is easy to miss, and
  “Find a city”, which suggests that any city is here.*
- **A chosen city stays clear of the score card, the buttons and the footer.** The old page drew 46 of the 108 cities partly under the
  buttons in a 600×500 embed. So about 40 get smaller there, but on parkingreform.org and in a 375×525 embed the typical city is about
  20% larger. The middle of the free area, not of the map, decides which city is chosen and where the zoom buttons zoom. *Rejected:
  testing the city's real outline instead of its box, because it helps only 2 cities at 600×500.*

### The score card

- **The headline is “26% of land is parking”, all in red, then “in the central city, excluding streets”.** *Rejected: “26% parking”,
  which isn't a sentence, so that the next line read as a broken one.*
- **It says “excluding streets”**, because the percentage is a share of 75% of the land. Counting streets, it would be 20% in Atlanta,
  not 26%. *Rejected: only saying so in the details, because people post the closed card.*
- **The city's name is the largest text after the number, and its state is spelled out**, smaller and in gray: “**Atlanta,** Georgia”.
  Many visitors aren't from the US. When the state doesn't fit next to the city, it goes on its own line, without the comma.
  “Washington, DC” stays as it is. *Rejected: all of it in one size, because that wraps 30 names.*
- **Panels look soft**: light lines inside, a light border, rounder corners and a small shadow. The darker lines made boxes in boxes.
- **Only the open details compare a city with others.** The goal is always less parking, and the closed card is what people post, so it
  must never suggest that a city is doing fine. *Rejected: “More parking than similar cities” under the percentage, because half of the
  cities would say “Less”.*
- **The comparison shows the 10 cities themselves**, as bars from the least parking to the most, with this city dark. They are the 10
  that the parking score uses, so nobody has to know what a median is. `primary`'s `comparison.ts` finds them. *Rejected: a bar filled
  to the score with a mark at 50, because the mark isn't clear, and the score in a grid with the other figures, which doesn't say what
  it compares.*
- **The details are short, and “All the numbers” opens a panel for researchers.** Most visitors want the comparison. The score, its
  method and the land areas matter to the few who cite them, so they move to the panel rather than go away. *Rejected: how people get to
  work, from our spreadsheet, because it is too hard to keep current.*
- **In the details, blue text with an arrow leaves the site**, and black text with a chevron at the right edge is part of it.
- **A community map says so only in its details**: “A community member maintains this data, not the Parking Reform Network.” The data is
  good, and the line at the top looked like a warning.
- **Connecticut gets the same map, buttons and top of the card, and nothing more.** We don't have the extra data for it.
  Its details compare a district with all the others, since there is no parking score, and its names stay “Manchester - Lower Main”.
  *Rejected: the other districts in the same town, because 130 of the 190 are the only one in theirs.*
- **“parkingreform.org” replaces “Parking Reform Network” in the footer**, so that a screenshot says where it came from without covering
  more map. *Rejected: the address under the logo, for the space it takes.*

### The code

- **No new dependency.**
- The Parking Reform Map shares `css/theme/`, so add to it, but don't change or remove what is there.

## PR 1: Draw a quieter map

- `createMap.ts` asks for `alidade_smooth`. Its attribution and `about-popup-credits-tail.html` no longer name Stamen Design. The layers
  menu calls it “High contrast”, which stops being true: “Map” and “Satellite” say what each one is.
- The prototype's filter is `grayscale(1) brightness(.81) contrast(1.86)`. It darkens the names, and leaves the buildings as light as
  they were. **Put it on each tile, and not on the tile pane**: the pane has no size of its own, and WebKit then ignores the filter.
- The lots are `colors.$parking-red`, opaque, with `mix-blend-mode: darken` on their pane. That lets the names show. It also keeps one
  red over buildings and open ground, which `multiply` doesn't: garages turned a darker red, as if that meant something.
- The boundary is 2px. On the satellite images, the lots keep today's fill and no blend.
- In a trial in the app, dragging stayed at 60 frames a second in Chromium and WebKit. **Open:** nobody has tried it on a real phone.

## PR 2: Soften the panels

- New values in `css/theme/`, next to the ones that the Parking Reform Map uses: an 8px radius, a border at 22% black, lines inside at
  12%, and a shadow of `0 1px 4px` at 14%. The card, the map's controls, the picker's list and the About popup use them.
- The plus, the minus and the layers icon get the gray and the line weight of the others.

## PR 3: Move the buttons onto the map

- About, the link button and full screen leave the header for a second group in the left column. Zoom and layers become one group. Until
  the next PR, the header holds only the picker.
- #434's branch has the full-screen link as a part of the map, and a `freeArea.ts` that keeps a city beside the card clear of the
  buttons. The column is now taller than the card, so below the card there are two places to try: right of the column, and under it.
- `about-popup-embed.html` says that the link button is at the top of the map.
- Tests: `freeArea.test.ts` gets the areas below the card. The browser tests of About, the link and full screen only change how they
  find the button.

## PR 4: Change the city from the score card

- The header goes. “Details” and “Change city” share a row, half each, and each half is one button of at least 44px. The chevron is at
  the right edge of its half.
- **Open:** a `<summary>` can't hold a second button. Try placing “Change city” over the right half of the row. If that breaks the
  keyboard or a screen reader, a button with `aria-expanded` replaces `<details>`. `freeArea.ts` measures the card down to its
  `<summary>`.
- The list opens over the card, with the search box at the top and a button that closes it. Escape closes it too, and focus goes back to
  “Change city”. Choices.js shows the chosen city when it is closed, so it needs a button of our own. The Parking Reform Map's search
  popup does this.
- The card is 300px wide, or what the column leaves on a narrower screen. At 335px, “Change district” fits only without its icon.
- #434's branch has the shadow that shows there is more to scroll on a short map, the list that shrinks to fit, and the footer's
  “parkingreform.org”.
- The benchmark waits for the name in `.scorecard-name`.
- By hand, on an iPhone: the list opens, the keyboard doesn't zoom the page, and the card isn't under the notch in landscape.

## PR 5: Write a new headline, and spell out the states

- The sizes, in a 300px card: the city 24px, the state 16px, the number 40px, “of land is parking” 20px, and the caption 14px. Below
  290px: 22, 14, 34, 18 and 13px. New York's “0.4%” is the widest number, so it is 32px. Keep the decimal as large as the rest, or it
  reads as 4%.
- On one line, 104 of the 108 cities fit with their state. Connecticut's names stay at 20px, where 10 of the 190 wrap.
- The comma needs no measuring: draw it before the state, hanging to its left. When the state wraps, the comma falls outside the box,
  which clips it. A screen reader should still hear it.
- `searchTerms.ts` has the states' names, and the search already finds both “GA” and “Georgia”. It says “District of Columbia” for DC.
- The list of cities uses the full names too. The line about community data at the top of the card goes.
- Tests: the unit that splits a name into a city and its state, with DC, Puerto Rico and a Connecticut district.

## PR 6: Save the land areas

- The panel needs three areas for each city: parking, all land excluding streets, and all land. **Measure them from our own GeoJSON.**
  In a trial, we compared 100 cities with our spreadsheet: all land was within 3% for each of them, and parking for 99. *Rejected:
  copying the spreadsheet, because it lacks 6 cities, and would go stale when someone edits a lot.*
- `add-city`, `update-lots` and `update-city-boundaries` write them to `city-stats.json`, for `primary` only.
- Memphis's outline doesn't end where it starts, so close it, or the formula gives nonsense.
- Tests: the unit that measures a shape, with a hole and with several parts. In `dataFolder.test.ts`, the areas agree with the GeoJSON,
  and the percentage is within 1.5 points of them. Today the largest gap is 1.1, for Arcata.

## PR 7: Put all the numbers in a panel

- The details keep the comparison, the parking reforms and the community note. “All the numbers” opens the panel over the card, and
  closing it goes back to the details.
- The panel has, in order: the 10 similar cities by name, which lead to those cities; the parking score and how it works; the land, in
  acres and hectares; the residents of the city and of its urbanized area; what kind of city it is, explained, since the terms are
  jargon; the parking reforms; a link to the method; and a CSV file of every city.
- A city without a score says why, as the details do today. The reason says “region”, not “urbanized area”: San Jose, Providence, New
  Haven and Worcester are the center of their own urbanized areas.
- Facts read naturally, except for the land and the residents, which are rows that a researcher can copy.
- The panel's text loads with the page, but the CSV file is written by the build, and downloaded only when someone asks.

## PR 8: Name the code after the new layout

- `packages/shared/src/js/header/`, `primary`'s `tests/header/`, `_header.scss` and the `header-` classes name a part of the page that
  is gone. Move them in with the score card, with no other change.

## For a maintainer

- **Before PR 4 reaches production**, the page on parkingreform.org has to change. It says “Click the drop-down in the upper-left
  corner”.
- **Before PR 7**, please check two rows of our data. Riverside has Henderson's population (317,610), and Virginia Beach has the
  urbanized area of Las Vegas (2,196,623), where Norfolk, next to it, has 1,451,578. Neither city has a score, so no score is wrong.

## Verification

- **Open:** the About popup's closed answers were never checked with find in page. Chrome and Firefox should open them, and Safari only
  partly supports that, so see what it does.
- For each PR, `pnpm lint && pnpm check && pnpm test`. Then build both apps, and run `test-dist` and `pnpm screenshots:update` for each.
- The screenshots have no map background, so look at PR 1 in the page itself, in WebKit too.
- Open both maps at 335×600, 375×525, 390×844, 600×500, 1230×600, 1200×675 and 1440×900. 1230×600 is the embed on parkingreform.org on a
  laptop, where the open card has to fit without scrolling. Try Atlanta; Newark, which has no score; San Bernardino, whose state wraps;
  New York, which has the only decimal; Menlo Park, a community map; and Connecticut's “Stamford - Transportation Center”.
- Shrink a 1200×675 screenshot to 360px, the width of a post on a phone. The city's shape, the lots and the percentage are still clear.
