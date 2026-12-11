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

/** Hours still payable, rounded down to the previous 30 minutes. */
export function remainingBillableHours(dateISO: string, endTime: string, now = new Date()): number {
  const end = shiftDateTime(dateISO, endTime);
  const minutes = Math.floor((end.getTime() - now.getTime()) / 60000);
  if (minutes <= 0) return 0;
  return (Math.floor(minutes / 30) * 30) / 60;
}

export function formatHoursLeft(hours: number): string {
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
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
