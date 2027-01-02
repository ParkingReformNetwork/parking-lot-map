# Parking Lot Map

The code behind https://parkingreform.org/parking-lot-map/ and https://parkingreform.org/ct-parking-lots/.

The code is fairly simple. We do not use frameworks like React or Svelte to keep things simple. However, we do use these techniques:

- TypeScript
- Sass, with the shared colors, sizes and borders in `packages/shared/src/css/theme`
- Reactive state management - see [State diagram](#state-diagram)

The repository is organized as a "monorepo":

- `packages/shared`: the core functionality for the map
- `packages/primary`: the map at https://parkingreform.org/parking-lot-map/
- `packages/ct`: the map at https://parkingreform.org/ct-parking-lots/ (CT == Connecticut)
- `packages/scripts`: scripts to help with adding and updatings data

# How tos

All the commands take place in a _terminal_, a text-based interface for interacting with your computer. On macOS, you can open the "Terminal" app. On Windows, you can use "Git Bash", which will be installed when you install Git below.

You will also need to install:

- Git, which we use for "version control": https://git-scm.com/book/en/v2/Getting-Started-Installing-Git
- Node.js, which is how we run JavaScript and our tests. Use the LTS at https://nodejs.dev/en/download/

To run the below commands, open your terminal app. Make sure you have `git clone`d the fork of your repository somewhere on your machine. Then, use `cd <directory>` to navigate there, e.g. `cd code/parking-lot-map`.

## Prereq: install

You must first install the project's dependencies before running any of the below commands.

```bash
❯ corepack enable pnpm
❯ pnpm install
❯ pnpm exec playwright install
```

## Start the server

```bash
# Open primary app:
❯ pnpm -F primary start

# Or, open CT app:
❯ pnpm -F ct start
```

Then open the URL it prints in a browser. This is http://127.0.0.1:1234, unless another server is already using that port. Hit `CTRL-C` to stop the server.

When the server is running, you can make any changes you want to the project. The page in the browser updates when you save a file.

## Run tests

```bash
❯ pnpm test
```

You can tests for a specific package with `-F`, e.g. `pnpm -F shared test`.

## Update the screenshots

Each app has images of its map in `tests/screenshots`. A pull request fails if it changes how the maps look without updating the images.

You need [Docker](https://docs.docker.com/get-started/get-docker/). The first run downloads about 1 GB.

```bash
# Check whether any image changed:
❯ pnpm screenshots

# Or, rewrite the images that changed:
❯ pnpm screenshots:update
```

Use `-F` for only one app, e.g. `pnpm -F primary screenshots`.

If you don't have Docker, open the failed "screenshots" check on your pull request, download the `screenshots` artifact from its summary page, and copy the folders in it into `packages`.

## Autoformat code

```bash
❯ pnpm fmt
```

## Lint code

"Linting" means using tools that check for common issues that may be bugs or low code quality.

```bash
❯ pnpm lint
```

## Icons

Icons come from [Font Awesome Free 6.7.2](https://fontawesome.com/icons) (CC BY 4.0). Use only those in its Free tier.

To add one, copy its SVG path data (the `d="..."` attribute) to a new `<symbol>` in [packages/shared/src/html/icon-sprite.html](packages/shared/src/html/icon-sprite.html). Then, use it in HTML:

```html
<svg aria-hidden="true"><use href="#icon-my-icon"></use></svg>
```

A link with the class `external-link` gets its arrow from the CSS.

## Update score card for existing city

Manually edit the values in the files `packages/primary/data/city-stats.json` and `packages/ct/data/city-stats.json`. Write numbers without quotes, commas, or “%”, such as `98715`.

[Start the server](#start-the-server) to make sure it's what you want.

Then, save your changes in Git (in a new branch) and open a pull request. See the section ["Make a contribution"](#make-a-contribution) below.

## Update parking lot data for existing city

Export the GeoJSON file and save it as the file `parking-lots-update.geojson` in the root of this repository. If the file already exists, overwrite it with your new data.

Then, determine the city/state name. This is the same as what we show in the city picker on the site, e.g. `St. Louis, MO`.

Now, run the following command, but replace the last part with the city/state name (in single quotes!). If you're adding to the Connecticut map, replace 'primary' with 'ct'.

```bash
❯ pnpm -F scripts update-lots 'primary' 'My City, AZ'
```

[Start the server](#start-the-server) to make sure it's what you want.

Then, save your changes in Git (in a new branch) and open a pull request. See the section ["Make a contribution"](#make-a-contribution) below.

## Update city boundaries for existing city

Export the GeoJSON file and save it as the file `city-update.geojson` in the root of this repository. If the file already exists, overwrite it with your new data.

Then, determine the city/state name. This is the same as what we show in the city picker on the site, e.g. `St. Louis, MO`.

Now, run the following command, but replace the last part with the city/state name (in single quotes!). If you're adding to the Connecticut map, replace 'primary' with 'ct'.

```bash
❯ pnpm -F scripts update-city-boundaries 'primary' 'My City, AZ'
```

For the main map, the script also gets the streets around the city again. See ["Get the streets around a city"](#get-the-streets-around-a-city).

[Start the server](#start-the-server) to make sure it's what you want.

Finally, save your changes in Git (in a new branch) and open a pull request. See the section ["Make a contribution"](#make-a-contribution) below.

## Add a new city

Export the city boundaries' GeoJSON and save it as the file `city-update.geojson` in the root of this repository. If the file already exists, overwrite it with your new data.

Also export the city's parking lots GeoJSON and save it as the file `parking-lots-update.geojson`.

Then, determine the city/state name, such as `St. Louis, MO`.

Now, run the following command, but replace the last part with the city/state name (in single quotes!). If you're adding to the Connecticut map, replace 'primary' with 'ct'.

```bash
❯ pnpm -F scripts add-city 'primary' 'My City, AZ'
```

For the main map, the script also gets the streets around the city. This can take a few minutes, and you can go on with the next step while it runs.

Next, manually fill in the score card entries in the `city-stats.json` for the app you're adding the city to. Search for the city name and update the values. Write numbers without quotes, commas, or “%”, such as `98715`.

[Start the server](#start-the-server) to make sure it's what you want. Also, autoformat the file with `pnpm fmt`.

Finally, save your changes in Git (in a new branch) and open a pull request. See the section ["Make a contribution"](#make-a-contribution) below.

## Get the streets around a city

The folder `packages/primary/data/streets` has the streets and water around each city of the main map, for the picture that shows when someone posts a link to it. They come from [OpenStreetMap](https://www.openstreetmap.org), through [a free server](https://overpass.private.coffee) that a small non-profit runs.

`add-city` and `update-city-boundaries` already get them. If the server was too busy, or you changed a boundary by hand, run:

```bash
❯ pnpm -F scripts update-streets
```

This asks the server only for cities that have no streets yet, or whose boundary has changed since. Usually that is none. You can stop it at any time, and a second run continues where the first stopped.

To get the latest streets for a city, delete its file and the folder `.git/overpass-answers`, where the script saves the server's answers for all your worktrees. Please do this only when a city needs it, since others share the server.

## Make a contribution

We use the typical forking model to make contributions by opening Pull Requests. See https://docs.github.com/en/get-started/quickstart/contributing-to-projects.

## Releases

### Try out a build locally

You can preview what a build will look like by running `pnpm -F primary build` or `pnpm -F ct build`. Then use either `pnpm -F primary serve-dist` or `pnpm -F ct serve-dist` to start the server.

You can also run our integration tests on built dist folder with `pnpm -F primary test-dist` and `pnpm -F ct test-dist`.

### Benchmark performance

Against a running production build of `primary` (see above), run `PORT=8080 pnpm -F scripts benchmark`, with the port that `serve-dist` printed, to measure initial page load and the cost of switching cities with a headless browser. It writes `benchmark-results/latest.json`; compare two runs with `pnpm -F scripts compare-benchmarks <before.json> <after.json>`. File paths start from the root of this repository. Options: `--runs N`, `--out <path>`, and `--headed`.

### Staging

We use continuous deployment, meaning that we re-deploy the site every time we merge a pull request to staging at https://parkingreform.org/plm-staging/ and https://parkingreform.org/ct-parking-lots-staging. You can check how the site renders about ~1-2 minutes after your change merges.

### Production

After you've confirmed staging looks good at https://parkingreform.org/plm-staging/ and https://parkingreform.org/ct-parking-lots-staging, you can manually trigger a deploy.

Go to https://github.com/ParkingReformNetwork/parking-lot-map/actions and open the "Deploy to prod" workflow. Initiate a build.

## State diagram

This shows the complex user interactions on the map, and what triggers what.

```mermaid
graph TD
    A[current city]
    F[user interaction w/ select element]

    C[share link URL]
    S[full-screen URL]
    W[address bar]

    B[map data loaded]
    D[scorecard entry]

    E[map position]
    H[user scrolling]

    T[user click on city]
    U[AND]

    G[zoom]
    R[zoom buttons]

    F -->|controls| A

    E -->|changes| B
    E -->|can change| A

    T --> U
    G --> U
    U --> |changes| A

    A -->|controls| C
    A -->|controls| S
    A -->|controls| W
    W -->|can change| A

    A -->|controls| B
    A -->|controls| D

    A -->|can change| E
    A -->|can reset| G

    H -->|controls| E
    R -->|controls| G
```

We use [reactive programming](https://en.wikipedia.org/wiki/Reactive_programming) to manage the application's state. This paradigm separates out state management from how the UI should render. Whenever the state is changed, the relevant UI elements will automatically update. For example:

```typescript
// Keep track of the value of a counter, starting at 0.
const counterObservable = new Observable<number>(0);

// Get existing DOM elements
const counterDisplay = document.getElementById("counter-display")!;
const incrementButton = document.getElementById("increment-button")!;

// Whenever the count changes values, this will re-render the UI with the
// updated value.
counterObservable.subscribe((count) => {
  counterDisplay.textContent = `Count: ${count}`;
});

// This binds the button to the counter so that when you click the button, the
// counter increases its value by 1. The call to .setValue() will then cause
// everything that has called `counterObservable.subscribe` to re-render.
incrementButton.addEventListener("click", () => {
  counterObservable.setValue(counterObservable.getValue() + 1);
});

// Initialize the UI
counterObservable.initialize();
```

Look at `Observable.ts` and its usages for how we use the reactive paradigm.

# License

The code has the [MIT License](LICENSE).

The files in `packages/primary/data/streets` are made from data that is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). They have the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/) (ODbL) instead. If you use them, credit OpenStreetMap, and share any changed version of the data under the same license.
