/**
 * Dutch statutory minimum hourly wage (gross) for employees aged 21 and older.
 *
 * Amount in force from 1 July 2026: €14.99 per hour (Rijksoverheid / Staatscourant).
 * The government resets this on 1 January and 1 July. Check it at least once a year
 * and update this single constant:
 * https://www.rijksoverheid.nl/themas/werk/minimumloon/bedragen-minimumloon/bedragen-minimumloon-2026
 */
export const DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE = 14.99;

/**
 * Illustrative share withheld on an extra shift (payroll tax and national insurance)
 * when the labour tax credit is not applied — a common case when this is not the
 * worker's only job. Real net pay depends on the person. This is an estimate, not
 * tax advice. Review when tax brackets change (yearly, together with the wage above).
 */
export const ESTIMATED_WITHHOLDING_RATE = 0.32;

export function estimateNetHourly(grossHourly: number): number {
  const net = grossHourly * (1 - ESTIMATED_WITHHOLDING_RATE);
  return Math.round(net * 100) / 100;
}

export function meetsMinimumWage(grossHourly: number): boolean {
  return grossHourly + 1e-9 >= DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE;
}
