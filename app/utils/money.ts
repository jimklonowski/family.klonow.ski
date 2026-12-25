// An old amount of US dollars in today's money, by consumer prices. A rough guide and no more: it
// says what the same basket of goods costs now, not what a wage or a house of the day is worth.

/**
 * The US Consumer Price Index, annual average, 1967 = 100, one figure a year from 1800. From the
 * Federal Reserve Bank of Minneapolis ("Consumer Price Index, 1800-"), which joins the Bureau of
 * Labor Statistics' index (1913 on) to three older studies; it calls everything before 1913 an
 * estimate. The last figure, for 2026, is the bank's own estimate of a year not yet over.
 *
 * Once a year: put the bank's final figure in place of the estimate and add the new year's.
 * `tests/notes.test.mjs` checks the count against the last year named here.
 */
const FIRST_YEAR = 1800
const INDEX: readonly number[] = [
  /* 1800 */ 51, 50, 43, 45, 45, 45, 47, 44, 48, 47,
  /* 1810 */ 47, 50, 51, 58, 63, 55, 51, 48, 46, 46,
  /* 1820 */ 42, 40, 40, 36, 33, 34, 34, 34, 33, 32,
  /* 1830 */ 32, 32, 30, 29, 30, 31, 33, 34, 32, 32,
  /* 1840 */ 30, 31, 29, 28, 28, 28, 27, 28, 26, 25,
  /* 1850 */ 25, 25, 25, 25, 27, 28, 27, 28, 26, 27,
  /* 1860 */ 27, 27, 30, 37, 47, 46, 44, 42, 40, 40,
  /* 1870 */ 38, 36, 36, 36, 34, 33, 32, 32, 29, 28,
  /* 1880 */ 29, 29, 29, 28, 27, 27, 27, 27, 27, 27,
  /* 1890 */ 27, 27, 27, 27, 26, 25, 25, 25, 25, 25,
  /* 1900 */ 25, 25, 26, 27, 27, 27, 27, 28, 27, 27,
  /* 1910 */ 28, 28, 29, 29.7, 30.1, 30.4, 32.7, 38.5, 45.2, 52.1,
  /* 1920 */ 60.2, 53.6, 50.3, 51.2, 51.5, 52.7, 53.2, 52.2, 51.6, 51.6,
  /* 1930 */ 50.2, 45.7, 41.0, 38.9, 40.2, 41.2, 41.7, 43.2, 42.3, 41.8,
  /* 1940 */ 42.1, 44.2, 49.1, 52.0, 52.9, 54.1, 58.6, 67.1, 72.2, 71.5,
  /* 1950 */ 72.3, 78.0, 79.8, 80.4, 80.7, 80.5, 81.7, 84.4, 86.7, 87.6,
  /* 1960 */ 88.9, 89.8, 90.9, 92.0, 93.2, 94.7, 97.5, 100.2, 104.5, 110.2,
  /* 1970 */ 116.7, 121.7, 125.7, 133.4, 148.2, 161.7, 171.0, 182.1, 196.0, 218.1,
  /* 1980 */ 247.6, 273.2, 290.0, 299.3, 312.2, 323.2, 329.4, 341.4, 355.4, 372.5,
  /* 1990 */ 392.6, 409.3, 421.7, 434.1, 445.4, 457.9, 471.3, 482.4, 489.8, 500.6,
  /* 2000 */ 517.5, 532.1, 540.5, 552.8, 567.6, 586.9, 605.8, 623.1, 647.0, 644.7,
  /* 2010 */ 655.3, 676.0, 689.9, 700.0, 711.4, 712.3, 721.2, 736.6, 754.6, 768.3,
  /* 2020 */ 777.7, 814.3, 879.4, 915.6, 942.7, 967.5, 1001.3
]

/** The first year there is a price for. */
export const PRICE_FROM = FIRST_YEAR
/** The year "today" means: the last one in the table. */
export const PRICE_YEAR = FIRST_YEAR + INDEX.length - 1
/** Before this year the prices are a historian's estimate, not a measured index. */
export const PRICE_MEASURED_FROM = 1913

/** How many of today's dollars buy what one dollar bought in `year`; undefined outside the table. */
export function dollarThen(year: number): number | undefined {
  const then = INDEX[year - FIRST_YEAR]
  return Number.isInteger(year) && then ? INDEX[INDEX.length - 1]! / then : undefined
}

/** `amount` dollars of `year` in today's dollars, unrounded. */
export function dollarsToday(amount: number, year: number): number | undefined {
  const times = dollarThen(year)
  return times === undefined ? undefined : amount * times
}

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const cents = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** An amount as it was written: "$4,000", "$1.50", and under a dollar "22.5 cents". */
export function dollars(n: number): string {
  if (n < 1) return `${Number((n * 100).toFixed(1))} cents`
  return `$${Number.isInteger(n) ? whole.format(n) : cents.format(n)}`
}

/**
 * An amount that is only a guide, to two figures: "$490", "$140,000", "$4.70". The index does not
 * support more, and three exact-looking figures would claim it did.
 */
export function roughDollars(n: number): string {
  const rounded = Number(n.toPrecision(2))
  return `$${rounded >= 10 ? whole.format(rounded) : cents.format(rounded)}`
}

/** Dollars and a year, as a `[[$12@1925|...]]` link carries them. */
export interface OldMoney {
  amount: number
  year: number
}

/**
 * What a money link means. `key` is the part before the bar: `$12@1925`, or `$@1925` to read the
 * amount from the words shown (`$1,200 a year`). Undefined when there is no amount, or no price
 * for the year: the words then stay plain text.
 */
export function oldMoney(key: string, words: string): OldMoney | undefined {
  const m = /^\$\s*([\d,]*\.?\d*)\s*@\s*(\d{4})$/.exec(key.trim())
  if (!m) return undefined
  const figure = m[1] || /\d[\d,]*(?:\.\d+)?/.exec(words)?.[0] || ''
  const amount = Number(figure.replace(/,/g, ''))
  const year = Number(m[2])
  if (!figure || !(amount > 0) || year >= PRICE_YEAR || dollarThen(year) === undefined) return undefined
  return { amount, year }
}
