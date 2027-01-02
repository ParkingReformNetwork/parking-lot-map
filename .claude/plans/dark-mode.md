# Add a dark mode

## Context

Visitors whose device is in dark mode get a bright page. Since version 27.3, Safari can also darken a light page by itself, once the
visitor turns on [Adaptive Dark Mode](https://webkit.org/blog/18541/introducing-adaptive-dark-mode/). We can't choose what that looks
like: it keeps most images as they are, and may turn off blending, which is how the street names show over the lots. Safari leaves a page
alone when the page says that it has a dark mode of its own.

**This waits until all of `map-redesign.md` is done**, since that changes the same panels. Then come the experiments below, before PR 1.

In a first trial, the dark map looked good for Atlanta and Newark, in Chromium and WebKit, and for New York in Chromium, with the panels
still light. The red lots stand out, and the streets and their names are easy to find.

## Decisions

- **The same Stadia tiles make the dark map, with a longer CSS filter**, unless an experiment finds a better background. Then dark mode
  downloads nothing more.
- **Red still means parking, and nothing else**, and the percentage and the lots are the same red as each other.
- **The satellite photos stay as they are**, with their see-through lots. Only the panels over them turn dark.
- **Open:** does an embed turn dark too? The page around it may be light whatever the visitor's device prefers. `fullScreen.ts` already
  knows when the map is embedded.
- **Open:** does dark mode only follow the device, or is there also a button? A button is one more thing in the column on the left, and has
  to remember its setting.
- **Open:** until dark mode is here, should the page tell Safari to leave it light, with `<meta name="color-scheme" content="light only">`?
  It is one line that can land at any time, and PR 2 would replace it. Nobody has tried it on our page, which needs Safari 27.3.

## PR 1: Name the colors by what they are for

- No visible change. `css/theme/_colors.scss` names most colors by how they look, such as `$white`. Name them for their use, such as the
  panel, its text and its lines, so that each can have a dark value.
- The colors that are written elsewhere move there too, such as the borders and the shadow in `_borders.scss`, and those of the city's
  boundary and the fade around it.

## PR 2: Turn the page dark when the device is

- Each color gets its dark value, and the head gets `<meta name="color-scheme" content="light dark">`. They land together, because the tag
  also turns the browser's own controls dark, and stops Safari from darkening the rest.
- Bootstrap, Choices.js and Leaflet bring light colors of their own, for the list of cities, the zoom buttons and the footer.
- The map gets what the experiments chose. Leaflet's light gray, which shows while the tiles load, becomes the color of the dark land.
- Tests: new images of the page in dark mode, with the details open and with the list of cities open. No other rule needs a test.

## Experiments, before PR 1

Try these on the finished redesign, and move each answer to the decisions.

- **The map.** The trial's starting point, which looks best so far:
  - Add `invert(1) contrast(0.8)` to the end of the filter on `.street-tiles .leaflet-tile`. The land is then dark gray, the streets nearly
    black, and the names light.
  - Change the lots' blending from `darken` to `lighten`, so that the names still show over them. The faint lines inside a lot then show
    more than on the light map. Compare it with solid lots, which hide the names.
  - Draw the boundary in `#ddd`, and the fade around the city in black at 45%.
- **Another background:** Stadia's `alidade_smooth_dark`, with `grayscale(1) brightness(1.3) contrast(1.35)`. Its street names are easier to
  read, but they are in capitals, and the railways stand out more than the streets.
- **Streets lighter than the land**, as on the light map. Inverting the tiles can't do this, so it needs another filter or background.
- **The red.** The light map's `#d90000` has a contrast of only 2.7 on a `#2a2a2a` panel, where large text needs 3. `#ff3b30` has about 4.
  Try it for both the percentage and the lots.
- **The panels.** They have to stand out from a dark map, where a shadow hardly shows. Try a gray that is lighter than the land, and a light
  border.

## Verification

- `pnpm lint && pnpm check && pnpm test`. Then build both apps, and run `test-dist` and `pnpm screenshots:update` for each.
- The light page looks the same as before, and only the new images show dark mode.
- Open both maps in dark mode at the sizes and cities in the redesign's verification: 335×600, 375×525, 390×844, 600×500, 1230×600,
  1200×675 and 1440×900, with Atlanta, Newark, New York, Menlo Park and “Stamford - Transportation Center”. Also zoom out to the whole
  country, and open the satellite images.
- Switch the device between light and dark while the page is open.
- In Safari 27.3 or later with Adaptive Dark Mode on, the page shows our dark mode and not Safari's. Try it in an embed too, since WebKit
  doesn't say how it treats those.
- Drag the dark map on a real phone, since its filter has two more steps.
