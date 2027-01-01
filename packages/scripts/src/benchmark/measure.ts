import type { Browser, Page } from "@playwright/test";

const SCORECARD_TITLE = ".scorecard-title";
const CHOICE_ITEM = ".choices__item--choice";

const INITIAL_CITY_TITLE = "Parking lots in Atlanta, GA";
const TARGET_CITY_ID = "corpus-christi-tx";
const TARGET_CITY_TITLE = "Parking lots in Corpus Christi, TX";

/** Milliseconds from the start of the navigation, on the browser's own clock. */
interface InitialLoadMarks {
  responseEndMs: number;
  firstContentfulPaintMs: number;
  /** When the largest resource finished downloading. */
  dataFetchedMs: number;
  /** When the score card was filled in, but not yet painted. */
  scorecardReadyMs: number;
  paintedMs: number;
}

interface CityChange {
  /** Only the synchronous JavaScript. */
  jsMs: number;
  /** Until the new score card is painted, which is what a visitor perceives. */
  paintedMs: number;
}

export interface RunResult {
  initialLoad: InitialLoadMarks;
  cityChange: CityChange;
  numCities: number;
  totalBytes: number;
  /** URL -> bytes transferred. */
  resources: Record<string, number>;
}

// To time a paint, this file posts a MessageChannel task from a
// requestAnimationFrame callback: the callback runs just before the frame is
// painted, and the task just after.

// A string, so that tsx doesn't transpile it: see `__name` in `measureRun()`.
const INITIAL_LOAD_INSTRUMENTATION = `
  window.__bench = { scorecardReady: null, painted: null };
  (function () {
    function poll() {
      var el = document.querySelector("${SCORECARD_TITLE}");
      if (el && (el.textContent || "").trim() === "${INITIAL_CITY_TITLE}") {
        window.__bench.scorecardReady = performance.now();
        var ch = new MessageChannel();
        ch.port1.onmessage = function () {
          window.__bench.painted = performance.now();
        };
        ch.port2.postMessage(0);
        return;
      }
      requestAnimationFrame(poll);
    }
    requestAnimationFrame(poll);
  })();
`;

async function measureInitialLoad(
  page: Page,
  baseUrl: string,
): Promise<InitialLoadMarks> {
  await page.goto(baseUrl, { waitUntil: "commit" });
  await page.waitForFunction(
    () => {
      const w = window as unknown as { __bench: { painted: number | null } };
      return w.__bench.painted != null;
    },
    undefined,
    { timeout: 60_000 },
  );

  return page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    const fcp = performance
      .getEntriesByType("paint")
      .find((entry) => entry.name === "first-contentful-paint");
    let largest: PerformanceResourceTiming | undefined;
    for (const entry of performance.getEntriesByType(
      "resource",
    ) as PerformanceResourceTiming[]) {
      if (!largest || entry.transferSize > largest.transferSize) {
        largest = entry;
      }
    }
    const { __bench } = window as unknown as {
      __bench: { scorecardReady: number; painted: number };
    };
    return {
      responseEndMs: nav?.responseEnd ?? 0,
      firstContentfulPaintMs: fcp?.startTime ?? 0,
      dataFetchedMs: largest?.responseEnd ?? 0,
      scorecardReadyMs: __bench.scorecardReady,
      paintedMs: __bench.painted,
    };
  });
}

/** Chooses a city in the city picker. Timed in the page, to leave out Playwright's round trips. */
async function measureCityChange(page: Page): Promise<CityChange> {
  const { title, ...cityChange } = await page.evaluate(
    ({ itemSelector, titleSelector }) =>
      new Promise<CityChange & { title: string }>((resolve, reject) => {
        const item = document.querySelector<HTMLElement>(itemSelector);
        if (!item) {
          reject(new Error(`Not in the city picker: ${itemSelector}`));
          return;
        }

        const start = performance.now();
        // Choices.js selects an item on `mousedown`. Setting the value of the
        // `<select>` would skip the work that it does.
        item.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        // Everything that reacts to the new city has now run, synchronously.
        const jsMs = performance.now() - start;

        requestAnimationFrame(() => {
          const channel = new MessageChannel();
          channel.port1.onmessage = () => {
            resolve({
              jsMs,
              paintedMs: performance.now() - start,
              title: (
                document.querySelector(titleSelector)?.textContent ?? ""
              ).trim(),
            });
          };
          channel.port2.postMessage(undefined);
        });
      }),
    {
      itemSelector: `${CHOICE_ITEM}[data-value="${TARGET_CITY_ID}"]`,
      titleSelector: SCORECARD_TITLE,
    },
  );

  if (title !== TARGET_CITY_TITLE) {
    throw new Error(
      `City change did not update the scorecard: expected "${TARGET_CITY_TITLE}", got "${title}"`,
    );
  }
  return cityChange;
}

/** Loads the map without a cache, then changes the city. */
export async function measureRun(
  browser: Browser,
  baseUrl: string,
): Promise<RunResult> {
  const context = await browser.newContext();
  const page = await context.newPage();

  // tsx wraps named functions in a `__name` helper, which doesn't exist in the
  // browser. This is a string, so that tsx doesn't wrap it too.
  await page.addInitScript(
    "globalThis.__name = globalThis.__name || function (f) { return f; };",
  );
  await page.addInitScript(INITIAL_LOAD_INSTRUMENTATION);

  const client = await context.newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.clearBrowserCache");
  await client.send("Network.setCacheDisabled", { cacheDisabled: true });

  const resources: Record<string, number> = {};
  const requestUrls = new Map<string, string>();
  client.on("Network.responseReceived", (event) => {
    requestUrls.set(event.requestId, event.response.url);
  });
  client.on("Network.loadingFinished", (event) => {
    const url = requestUrls.get(event.requestId) ?? event.requestId;
    // `encodedDataLength` is the size after compression.
    resources[url] = (resources[url] ?? 0) + event.encodedDataLength;
  });

  try {
    const initialLoad = await measureInitialLoad(page, baseUrl);
    const numCities = await page.locator(CHOICE_ITEM).count();
    const cityChange = await measureCityChange(page);
    return {
      initialLoad,
      cityChange,
      numCities,
      totalBytes: Object.values(resources).reduce((a, b) => a + b, 0),
      resources,
    };
  } finally {
    await context.close();
  }
}
