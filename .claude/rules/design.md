---
paths:
  - "packages/*/src/css/**"
  - "packages/*/src/index.html"
  - "packages/*/src/html/**"
  - "packages/*/src/js/scorecard.ts"
  - "packages/shared/src/js/header/**"
  - "packages/shared/src/js/map/**"
  - "packages/shared/assets/images/**"
  - "packages/*/tests/screenshots/**"
---

# Design

The page makes one point: how much of a city is parking. Each thing on it helps a visitor see that, or stays out
of the way. The words are part of the design, and `.claude/rules/writing-for-visitors.md` covers them.

## What stands out

- **Red means parking, and nothing else.** The lots and the percentage are the same red, so the number explains the
  map without a key. There are two exceptions: zoomed out, the cities are red too, because gray ones are hard to
  find, and on satellite images the lots are see-through, so that people can check for parked cars.
- **To make the lots stand out, quiet what is around them.** Everything else starts gray, and has to earn more.
- **Quiet, but still a map.** People have to recognize their city, and find their own street by name.
- **Open:** whether to add a color or change the font. A review against the Parking Reform Network's brand guide
  comes next. Until then, ask before doing either.

## What goes where

- **The closed score card is what people post**, so a screenshot of it has to make sense alone: which city, how much
  parking, a share of what, and where it came from.
- **The closed card never suggests that a city is doing fine.** The goal is always less parking. Comparisons with
  other cities go in the details, since half of the cities would look good in them.
- **Put each fact as deep as its readers will go.** The percentage is for everyone, the details are for the curious, and
  the method and the jargon are for the researchers who cite us. When a part is too full, move something deeper,
  or cut it if we can't keep it current.
- **The score card is about the city.** A control for the map or the page goes with the map's buttons.
- **A disclaimer is a plain sentence in the details**, not a warning. At the top, it makes good data look bad.
- **Connecticut's map gets what both maps can share, and little more**, since few people use it. Where its data differs,
  design for the data it has: `primary`'s card with the gaps left in looks broken.

## How it looks

- **Leave breathing room.** If a part is crowded, take something out before you make the text smaller.
- **No boxes in boxes.** A panel has one soft edge, from `css/theme/`, and space or a light line divides what is
  inside. A little depth keeps a gray page from looking flat.
- **Size says what matters**: the percentage, then the city's name, then the rest. What is secondary is smaller and gray.
- **Describe a fact rather than label it**, as the book _Refactoring UI_ advises: “498,715 city residents”, not
  “City residents: 498,715”. Keep the label when the value means nothing alone, such as a score or a station's name.
  Rows of labels and values are for numbers that a researcher copies.
- **Compare with real things.** Ten similar cities as bars need no explanation, where a mark at the median does.
- **Icons share one gray and one weight**, and look smaller than the area that can be tapped. Add a word when an icon
  could mean two things: a magnifying glass is also “zoom in”.
- **Show how much of a row can be tapped**, such as with a chevron at its far edge. A chevron opens something here,
  and the diagonal arrow leaves the site.

## Every size

All of these have to work. When they conflict, the first ones win:

1. A phone, and a screenshot in a social media post. Shrink a 1200×675 screenshot to 360px wide: the city's shape,
   the lots and the percentage should still be clear.
2. The embed on parkingreform.org, which is 1230×600 on a laptop.
3. Smaller embeds, down to 335×600. Height runs out first, and the FAQ suggests 525px.
4. A large window on a computer.

- **Whatever covers the map makes the city smaller.** So measure a new layout on every city, not only Atlanta: the
  typical city, the worst one, and how many shrink.
- **Nothing covers the chosen city when the page opens.** What a visitor opens may cover it, until they close it.
- **Try the awkward cities**: New York, with the only decimal; San Bernardino, with a long name and the highest
  percentage; Newark, without a score; Menlo Park, a community map; and Connecticut's “Stamford - Transportation
  Center”.

## Deciding on a design

**Ask before a new look or layout**: what the page emphasizes, where things go, and the headline's words. Decide the
small things yourself, such as spacing, sizes and an icon's weight, and show the result.

- **Start from the real page**, at the sizes above, and say what is wrong with it before you propose a change. “Leave
  it alone” is a fine answer.
- **Show the options; don't only describe them.** For a few small ones, images are enough. For a layout, build a Claude
  artifact with real maps, cities and numbers, at their real size, beside what is on `main`.
- **Recommend one option, and say what each costs.** If none is liked, bring new ones rather than argue for the old.
- **In the next round, keep only what is still undecided**, and update the same artifact. When all of it is settled,
  look at the whole page again, since parts that each look good can be too much together.
- **Link the artifact in the plan**, and say which version in it to build.
- **A prototype doesn't prove the design.** In the app, check it over the real map, which the committed screenshots leave
  out. One background that looked good in a prototype lost the small streets there. Stadia Maps limits how many tiles we
  load in development, so don't reload it more than you need to.
