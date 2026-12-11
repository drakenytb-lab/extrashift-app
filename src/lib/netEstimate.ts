/**
 * One knob for the on-screen net estimate.
 * Net ≈ this share of gross. It is not a tax table. Change this number to retune the estimate.
 */
export const NET_OF_GROSS_FACTOR = 0.85;

/** Estimated net pay for the whole shift, rounded to the nearest euro. */
export function estimateNetEarnings(grossHourly: number, durationHours: number): number {
  const gross = grossHourly * Math.max(0, durationHours);
  return Math.round(gross * NET_OF_GROSS_FACTOR);
}
