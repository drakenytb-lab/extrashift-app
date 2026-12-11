import { distanceKmBetween } from './geo';

export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface RouteEstimate {
  distanceKm: number;
  walkMinutes: number;
  bikeMinutes: number;
  carMinutes: number;
  /** `osrm` today. Swap the fetcher for Google Distance Matrix without changing callers. */
  source: 'osrm' | 'haversine';
}

const WALK_KMH = 5;
const BIKE_KMH = 15;
const CAR_KMH = 35;

let rememberedWorkerPoint: RoutePoint | null = null;

/** Set only after the LIVE tab asks for the device location. */
export function rememberWorkerPoint(point: RoutePoint | null): void {
  rememberedWorkerPoint = point;
}

export function getRememberedWorkerPoint(): RoutePoint | null {
  return rememberedWorkerPoint;
}

function minutesAt(distanceKm: number, kmh: number): number {
  return Math.max(1, Math.round((distanceKm / kmh) * 60));
}

function haversineEstimate(from: RoutePoint, to: RoutePoint): RouteEstimate {
  const distanceKm = distanceKmBetween(from.lat, from.lng, to.lat, to.lng);
  return {
    distanceKm,
    walkMinutes: minutesAt(distanceKm, WALK_KMH),
    bikeMinutes: minutesAt(distanceKm, BIKE_KMH),
    carMinutes: minutesAt(distanceKm, CAR_KMH),
    source: 'haversine',
  };
}

interface OsrmLeg {
  distanceKm: number;
  durationMinutes: number;
}

async function osrmLeg(profile: 'driving' | 'bike' | 'foot', from: RoutePoint, to: RoutePoint): Promise<OsrmLeg> {
  const path = `${from.lng},${from.lat};${to.lng},${to.lat}`;
  const response = await fetch(
    `https://router.project-osrm.org/route/v1/${profile}/${path}?overview=false`
  );
  if (!response.ok) throw new Error('osrm');
  const body = (await response.json()) as {
    routes?: Array<{ distance?: number; duration?: number }>;
  };
  const route = body.routes?.[0];
  if (!route || route.distance == null || route.duration == null) throw new Error('osrm');
  return {
    distanceKm: route.distance / 1000,
    durationMinutes: Math.max(1, Math.round(route.duration / 60)),
  };
}

/**
 * Road distance and walk / bike / car times.
 * Uses the public OSRM demo. Replace `osrmLeg` with Google Distance Matrix later.
 * Any failed leg falls back to a straight-line estimate.
 */
export async function estimateRoute(from: RoutePoint, to: RoutePoint): Promise<RouteEstimate> {
  const fallback = haversineEstimate(from, to);
  const [car, bike, walk] = await Promise.all([
    osrmLeg('driving', from, to).catch(() => null),
    osrmLeg('bike', from, to).catch(() => null),
    osrmLeg('foot', from, to).catch(() => null),
  ]);
  if (!car && !bike && !walk) return fallback;
  const distanceKm = car?.distanceKm ?? bike?.distanceKm ?? walk?.distanceKm ?? fallback.distanceKm;
  const carMinutes = car?.durationMinutes ?? minutesAt(distanceKm, CAR_KMH);
  // The public OSRM demo often answers bike and foot with the driving route.
  // When that happens, estimate those modes from the road distance instead.
  const bikeMinutes =
    bike && bike.durationMinutes > carMinutes * 1.25
      ? bike.durationMinutes
      : minutesAt(distanceKm, BIKE_KMH);
  const walkMinutes =
    walk && walk.durationMinutes > carMinutes * 1.8
      ? walk.durationMinutes
      : minutesAt(distanceKm, WALK_KMH);
  return {
    distanceKm,
    walkMinutes,
    bikeMinutes,
    carMinutes,
    source: 'osrm',
  };
}

const routeCache = new Map<string, Promise<RouteEstimate>>();

export function estimateRouteCached(from: RoutePoint, to: RoutePoint): Promise<RouteEstimate> {
  const key = [
    from.lat.toFixed(3),
    from.lng.toFixed(3),
    to.lat.toFixed(3),
    to.lng.toFixed(3),
  ].join(',');
  const cached = routeCache.get(key);
  if (cached) return cached;
  const pending = estimateRoute(from, to);
  routeCache.set(key, pending);
  return pending;
}
