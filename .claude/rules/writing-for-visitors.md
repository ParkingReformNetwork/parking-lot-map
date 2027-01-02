---
paths:
  - "packages/*/src/index.html"
  - "packages/*/src/html/**"
  - "packages/*/src/js/scorecard.ts"
  - "packages/shared/src/js/city-picker/**"
  - "packages/shared/src/js/page-buttons/**"
---

# Writing for visitors

Most visitors are urbanists or work on policy. But the map is meant to spread, so others arrive from a
shared link and have never thought about parking. Many of both groups read English as a second
language. Every label, message and answer is for all of them.

## One text for experts and newcomers

- **Let the structure sort the readers.** A heading is the question a visitor would ask. The first
  sentence answers it, and the details follow. A newcomer can stop after that sentence, and an expert can
  find the method without reading the rest.
- **Explain a term in passing.** Put its meaning in the sentence that needs it: “Many cities require new
  buildings to have a minimum number of parking spaces.” Experts read past that, where a definition of
  “parking minimums” would slow them down.
- **Never comment on how hard something is.** “Simply”, “just” and “in other words” talk down to everyone.
- **Give the real method, with its numbers.** Say what is divided by what, what we assumed, and what
  we left out. Experts trust a number they can check. Link to the methodology for the rest.
- **Watch for words that mean something else to experts.** To a planner, a “parking ratio” is the
  number of spaces for each unit of floor area.
- **Argue with facts, and only where the question is why parking matters.** The other answers explain the
  map and take no side.

## Sentences

- **One idea in each**, in the active voice, with a named subject. “We” is the Parking Reform Network.
  Past about 20 words, look for the place to split it.
- **Choose the common word**: “use”, not “utilize” or “dedicate”. Avoid idioms and figures of speech,
  which are hard to translate: not “a sea of asphalt”.
- **Assume no knowledge of the US.** Write “US cities” where it matters, and spell out an abbreviation,
  including our own: “Parking Reform Network”, not “PRN”.
- **Use a list for three or more parallel things**, and numbered steps for instructions, with one action in
  each.
- **A link's words say what the reader gets**, never “click here” or “learn more”.

## Sounding like a person

Generated text has habits that readers notice, and then they trust the page less. Cut these:

- A sentence that says what something is not in order to say what it is: “It's not only a map, it's…”.
  Say what it is. A real misreading is worth correcting, such as what “central city” doesn't mean.
- Groups of three made for the rhythm, when there are two things to say or five.
- Praise and importance with no fact behind them: “powerful”, “vital”, “seamlessly”, “vibrant”.
- A last sentence that repeats the answer, or an opening one that announces it.
- Em dashes, and questions that the next sentence answers. The FAQ's headings are the exception.

Then read it aloud. If you wouldn't say it to a colleague, rewrite it.

## Names

Each thing has one name, the one on the screen:

- **Central city** is the area that the main map measures, and **district** is Connecticut's. A newcomer
  hasn't met either name, and an expert may take “central city” to mean a whole municipality, so the FAQ
  explains both.
- **Percentage** is the share of that area used for parking. **Parking score** compares that percentage
  with other cities', and only the main map has it.
- **Urbanized area** is the Census term that the score uses, so don't swap it for “metropolitan area”,
  which is larger.

## Staying true

- **Leave out what goes stale**: a year, an exact count of cities, or where a button is, unless the
  reader has to find it. “More than 100” lasts longer than “108”.
- **Check a claim about the numbers against the data** in `packages/*/data/` before you write it.
- **Both maps share an answer only when every word is true of both.** Shared answers are in
  `packages/shared/src/html/`.
