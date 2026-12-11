import { NET_OF_GROSS_FACTOR } from '../lib/netEstimate';

/**
 * Dutch statutory minimum hourly wage (gross) for employees aged 21 and older.
 *
 * Amount in force from 1 July 2026: €14.99 per hour (Rijksoverheid / Staatscourant).
 * The government resets this on 1 January and 1 July. Check it at least once a year
 * and update this single constant:
 * https://www.rijksoverheid.nl/themas/werk/minimumloon/bedragen-minimumloon/bedragen-minimumloon-2026
 */
export const DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE = 14.99;

/** Hourly net using the single factor in src/lib/netEstimate.ts. An estimate, not tax advice. */
export function estimateNetHourly(grossHourly: number): number {
  return Math.round(grossHourly * NET_OF_GROSS_FACTOR * 100) / 100;
}

export function meetsMinimumWage(grossHourly: number): boolean {
  return grossHourly + 1e-9 >= DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE;
}
