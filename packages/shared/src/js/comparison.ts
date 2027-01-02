/** `others` completes the sentence, such as “10 cities of similar size”. */
export function describeComparison(
  percentage: number,
  otherPercentages: readonly number[],
  others: string,
): string {
  const lower = otherPercentages.filter((other) => other < percentage).length;
  const higher = otherPercentages.filter((other) => other > percentage).length;
  if (lower === higher) return `In the middle of ${others}`;

  const count = Math.max(lower, higher);
  const amount = lower > higher ? "More" : "Less";
  const quantity = count === otherPercentages.length ? "all" : `${count} of`;
  return `${amount} parking than ${quantity} ${others}`;
}

export interface Bar {
  value: number;
  isCurrent: boolean;
}

function formatBar({ value, isCurrent }: Bar, highest: number): string {
  const className = isCurrent
    ? "scorecard-bar scorecard-bar-current"
    : "scorecard-bar";
  // Without a minimum, New York's 0.4% would not show. But a bar that counts nothing shouldn't.
  const height = value === 0 ? "0" : `max(2px, ${(value / highest) * 100}%)`;
  return `<div class="${className}" style="height: ${height}"></div>`;
}

/** The bars go from the least parking to the most. */
export function formatComparison(
  description: string,
  bars: readonly Bar[],
): string {
  const highest = Math.max(...bars.map(({ value }) => value));
  // The bars are hidden from screen readers, since the sentence above them says the same.
  return `
    <div>
      <p class="scorecard-comparison">${description}</p>
      <div aria-hidden="true">
        <div class="scorecard-bars">
          ${bars.map((bar) => formatBar(bar, highest)).join("")}
        </div>
        <div class="scorecard-bars-ends">
          <span>Less parking</span>
          <span>More parking</span>
        </div>
      </div>
    </div>`;
}
