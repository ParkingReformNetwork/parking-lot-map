# Redesign the map page

## Context

A UI review on 2027-01-01, at phone, embed and desktop sizes. The page should keep the red parking lots as its highlight, work on
a phone and in a 525px-tall embed, and still make sense as a screenshot on social media.

An interactive prototype of what was chosen is at https://claude.ai/artifact/98ezAfZFCdrMsByhb91g1e (private to Eric). Its source
has CSS and wording to start from.

What gets in the way today: **the city's name shows twice**, in the city picker and in the score card.

## Decisions

- **Red means parking, and nothing else.** The boundary is dark gray, since the percentage is large and in the lots' red. *Rejected:
  a small red square in the score card as a key, because the red number already makes the link.*
- **The streets outside the city fade**, since the percentage doesn't count them. `map/outsideCities.ts` draws the fade in a pane of its
  own, between the map's background and the parking lots. The satellite images fade too. *Rejected: satellite images
  without the fade, because the city is hard to pick out of a busy photo.*
- **The score card says “excluding streets”**, because the percentage is a share of 75% of the land. *Rejected: “parking lots and garages”,
  which leaves no room to say so on a phone, and a line of its own, which looks bad.*
- **Only the open details compare a city with others.** The goal is always less parking, and the closed card is what people post, so it must
  never suggest that a city is doing fine. *Rejected: “More parking than similar cities” under the percentage, because half of the cities
  would say “Less”.*
- **The comparison shows the 10 cities themselves**, as bars from the least parking to the most, with this city dark. They are the 10 that
  the parking score uses, so nobody has to know what a median is. `primary`'s `comparison.ts` says how we know which 10. *Rejected: a bar
  filled to the score with a mark at 50, because the mark isn't clear, and the score in a grid with the other figures, which doesn't say
  what it compares.*
- **The score stays as a line of text**, since the FAQ and parkingreform.org explain it.
- **Facts read naturally, with the number first**: “498,715 city residents”. *Rejected: rows of labels and values, which read like a form,
  and full sentences, which hide the numbers.*
- **No card names the city type**, which is jargon. It only decides which reason a city without a score gives. The reason says “region”,
  not “urbanized area”: San Jose, Providence, New Haven and Worcester are the center of their own urbanized areas.
- **Connecticut's card has its own design**, and compares a district with all the others, since there is no parking score. The county goes
  from the card, but stays in the data for the picker's search. *Rejected: the other districts in the same town, because 130 of the 190
  are the only one in theirs, and a card with two facts and no button, which doesn't say whether 34% is a lot.*
- **A community map says so as a credit, not a warning.** What matters is that the Parking Reform Network isn't responsible for the data.
- **Zoomed out, the cities stay red and nothing fades.** In a trial, gray boundaries were hard to find on a map of the US or of
  Connecticut. On every screen from 335×525 up, a chosen city is shown closer than zoom 12, so the fade starts there. Keep that true when
  the free area changes.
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

## PR 1: Compare a Connecticut district with the others

- “Compare” replaces “Details” on the button.
- “More parking than 140 of the other 189 districts”, over a histogram of every district's percentage in steps of 5, with this district's bar
  dark. The sentence follows the same rules as `describeComparison` in `primary`'s `comparison.ts`, and the bars can use the
  styles in `_scorecard-details.scss`.
- This replaces the list in `detailsHtml`, and the `ul` rule in `_scorecard-details.scss`.
- Under it: “Stamford has 135,470 residents.”, then “Transit station: Glenbrook” if there is one. The town is the part of the name before
  “ - ”.
- Unit tests: the sentence, which bar is dark, and a district without a station. The card needs its first screenshot of the details.

## PR 2: Move the header into the score card

- `header.html` goes away. The picker, the About button, the link button and the full-screen link form the first row of
  `scorecard.html`. The `<h1>` becomes `sr-only` as a whole. The benchmark waits for the
  name in its `.scorecard-name`.
- **The picker**: a 1px border, and the city's name in semibold, 16px on small screens and 18px on others. A long name wraps, where today
  it is cut off. Its list is as wide as the card. `ct`'s `overrides.scss` only sets the picker's width, so it goes away.
- **The card** is 300px wide, or whatever the map's controls leave on a narrower screen. Every button stays at least 44px. At 335px, that
  leaves about 160px for the picker. Every name fits there at 16px, in up to two lines on the main map, and three for 9 of
  Connecticut's. At 18px, three names there have a word that is too wide.
- From 480px, an embed also has the full-screen link, so check that the picker still has room.
- The offsets in `_controls.scss` and `_scorecard.scss` no longer need `$header-height`. The card's `$top` also limits its height, so
  that the details scroll on a short map. Check the order in `_zindex.scss`: the open list covers the rest of the card.
- The footer's prefix becomes “parkingreform.org”, and leads to that address rather than to the donation page.
- Expect every screenshot but the About popup and the layers menu to change.
- By hand, on an iPhone: the list opens, the keyboard doesn't zoom the page, and the card isn't under the notch in landscape.

## PR 3: Name the code after the new layout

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
- Open both maps at 335×600, 375×525, 390×844, 1230×600, 1200×675 and 1440×900. 1230×600 is the embed on parkingreform.org on a
  laptop, where the open card has to fit without scrolling. Try Atlanta, Newark, Connecticut's “Manchester - Lower Main”, which
  is tall and has a long name, and a community map, which has a note in its card.
- Shrink a 1200×675 screenshot to 360px, the width of a post on a phone. The city's shape, the lots and the percentage are still clear.
