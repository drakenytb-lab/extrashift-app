/** Rough door-to-door speed used only for the approximate travel time. */
export const APPROX_TRAVEL_KMH = 35;

export function minutesUntilShiftStart(dateISO: string, startTime: string, now = new Date()): number {
  const [year, month, day] = dateISO.split('-').map(Number);
  const [hour, minute] = startTime.split(':').map(Number);
  const start = new Date(year, (month || 1) - 1, day || 1, hour || 0, minute || 0, 0, 0);
  return Math.round((start.getTime() - now.getTime()) / 60000);
}

/** Travel time in minutes, rounded up to the next 5 minutes. */
export function approximateTravelMinutes(distanceKm: number): number {
  const rawMinutes = (distanceKm / APPROX_TRAVEL_KMH) * 60;
  return Math.max(5, Math.ceil(rawMinutes / 5) * 5);
}

/**
 * How soon the worker can begin.
 * Travel time, but never earlier than the shift's own start.
 */
export function minutesUntilYouCanStart(minutesUntilStart: number, travelMinutes: number | null): number {
  const waitForStart = Math.max(0, minutesUntilStart);
  if (travelMinutes == null) return waitForStart;
  return Math.max(waitForStart, travelMinutes);
}
