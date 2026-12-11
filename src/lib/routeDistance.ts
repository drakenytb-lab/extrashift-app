import { distanceKmBetween } from './geo';

export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface ModeRoute {
  minutes: number;
  distanceKm: number;
}

export interface RouteEstimate {
  walk: ModeRoute;
  bike: ModeRoute;
  car: ModeRoute;
  /** Valhalla today. Swap `fetchModeRoute` for Google Distance Matrix later. */
  source: 'valhalla' | 'osrm' | 'haversine';
}

const WALK_KMH = 5;
const BIKE_KMH = 15;
const CAR_KMH = 35;

const VALHALLA_URL = 'https://valhalla1.openstreetmap.de/route';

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

function mode(distanceKm: number, kmh: number): ModeRoute {
  return { distanceKm, minutes: minutesAt(distanceKm, kmh) };
}

function haversineEstimate(from: RoutePoint, to: RoutePoint): RouteEstimate {
  const distanceKm = distanceKmBetween(from.lat, from.lng, to.lat, to.lng);
  return {
    walk: mode(distanceKm, WALK_KMH),
    bike: mode(distanceKm, BIKE_KMH),
    car: mode(distanceKm, CAR_KMH),
    source: 'haversine',
  };
}

type Costing = 'pedestrian' | 'bicycle' | 'auto';

async function valhallaLeg(costing: Costing, from: RoutePoint, to: RoutePoint): Promise<ModeRoute> {
  const response = await fetch(VALHALLA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      locations: [
        { lat: from.lat, lon: from.lng },
        { lat: to.lat, lon: to.lng },
      ],
      costing,
      directions_options: { units: 'kilometers' },
    }),
  });
  if (!response.ok) throw new Error('valhalla');
  const body = (await response.json()) as {
    trip?: { summary?: { time?: number; length?: number } };
  };
  const summary = body.trip?.summary;
  if (summary?.time == null || summary.length == null) throw new Error('valhalla');
  return {
    minutes: Math.max(1, Math.round(summary.time / 60)),
    distanceKm: summary.length,
  };
}

async function osrmLeg(profile: 'foot' | 'bike' | 'driving', from: RoutePoint, to: RoutePoint): Promise<ModeRoute> {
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
    minutes: Math.max(1, Math.round(route.duration / 60)),
    distanceKm: route.distance / 1000,
  };
}

async function modeRoute(
  costing: Costing,
  osrmProfile: 'foot' | 'bike' | 'driving',
  kmh: number,
  from: RoutePoint,
  to: RoutePoint,
  straightKm: number
): Promise<{ leg: ModeRoute; source: RouteEstimate['source'] }> {
  try {
    return { leg: await valhallaLeg(costing, from, to), source: 'valhalla' };
  } catch {
    try {
      return { leg: await osrmLeg(osrmProfile, from, to), source: 'osrm' };
    } catch {
      return { leg: mode(straightKm, kmh), source: 'haversine' };
    }
  }
}

/**
 * Walk, bike, and car each get their own road distance and time.
 * Valhalla first, then OSRM, then a straight-line estimate.
 * Replace `valhallaLeg` with Google Distance Matrix without changing callers.
 */
export async function estimateRoute(from: RoutePoint, to: RoutePoint): Promise<RouteEstimate> {
  const straightKm = distanceKmBetween(from.lat, from.lng, to.lat, to.lng);
  const [walk, bike, car] = await Promise.all([
    modeRoute('pedestrian', 'foot', WALK_KMH, from, to, straightKm),
    modeRoute('bicycle', 'bike', BIKE_KMH, from, to, straightKm),
    modeRoute('auto', 'driving', CAR_KMH, from, to, straightKm),
  ]);
  const source = [walk, bike, car].some((item) => item.source === 'valhalla')
    ? 'valhalla'
    : [walk, bike, car].some((item) => item.source === 'osrm')
      ? 'osrm'
      : 'haversine';
  return { walk: walk.leg, bike: bike.leg, car: car.leg, source };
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
