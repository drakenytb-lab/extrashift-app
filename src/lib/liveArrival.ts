/** Rough door-to-door speed used only for the approximate travel time. */
export const APPROX_TRAVEL_KMH = 35;

export function shiftDateTime(dateISO: string, time: string): Date {
  const [year, month, day] = dateISO.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(year, (month || 1) - 1, day || 1, hour || 0, minute || 0, 0, 0);
}

export function minutesUntilShiftStart(dateISO: string, startTime: string, now = new Date()): number {
  const start = shiftDateTime(dateISO, startTime);
  return Math.round((start.getTime() - now.getTime()) / 60000);
}

/** Whole minutes still left. Counts down with the clock. No 30-minute step. */
export function remainingMinutes(dateISO: string, endTime: string, now = new Date()): number {
  const end = shiftDateTime(dateISO, endTime);
  return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 60000));
}

/** Hours still payable, from the exact minutes left. */
export function remainingBillableHours(dateISO: string, endTime: string, now = new Date()): number {
  return remainingMinutes(dateISO, endTime, now) / 60;
}

/** Under an hour stays `38 min`. Longer times read `1h 04m`. */
export function formatDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.floor(totalMinutes));
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function formatMinutesLeft(total: number): string {
  return formatDuration(total);
}

export function formatHoursLeft(hours: number): string {
  return formatMinutesLeft(Math.round(hours * 60));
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
