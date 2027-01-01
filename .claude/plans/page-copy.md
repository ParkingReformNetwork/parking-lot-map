# Correct the out-of-date text

## Context

The pages describe themselves in search results and link previews with text copied from a WordPress excerpt. It ends mid-sentence with
“…”, and some of it is no longer true.

## PR 1: Describe the maps as they are now

In both `index.html` files:

- **The main map's description** says “over 50 cities” and has 108. It says to click the icon “in the upper right corner”, but the
  picker is on the left. Use this in `description`, `og:description` and `twitter:description`: “See how much land more than 100
  cities give to parking. Pick a city for a map of its parking lots, its parking score and its parking reforms.”
- **Connecticut's description**: “See how much land town centers and station areas across Connecticut give to parking. Pick a
  district for a map of its parking lots.”
- **The copyright lines** say 2023 and 2025. Drop the year, so that it can't go stale.
- **The FAQ**: “How is the parking ratio calculated” needs its question mark, and “Wordpress” is “WordPress”.

No tests: this is text alone.

## Verification

- `pnpm lint`, and a look at “About” in both apps.
- After the deploy, paste each map's link where it gets a preview. Some sites keep the old one for a while.
