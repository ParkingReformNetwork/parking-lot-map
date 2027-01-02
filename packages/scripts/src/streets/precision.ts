/** About a meter, in degrees. */
const DECIMALS = 5;
export const TOLERANCE = 10 ** -DECIMALS;

export const roundDegrees = (value: number) => Number(value.toFixed(DECIMALS));
