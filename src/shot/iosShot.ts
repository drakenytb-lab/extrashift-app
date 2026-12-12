export type ShotTab = 'live' | 'asap' | 'full';

export type IosShot = {
  tab: ShotTab;
  screen: 'home' | 'detail';
  clock: Date | null;
};

type Listener = () => void;

let current: IosShot | null = null;
const listeners = new Set<Listener>();

function isTab(value: string | null): value is ShotTab {
  return value === 'live' || value === 'asap' || value === 'full';
}

export function parseShotUrl(url: string): IosShot | null {
  if (!url.includes('://shot')) return null;
  let params: URLSearchParams;
  try {
    params = new URL(url).searchParams;
  } catch {
    return null;
  }
  const tab = params.get('tab');
  const clockRaw = params.get('clock');
  const clock = clockRaw ? new Date(clockRaw) : null;
  return {
    tab: isTab(tab) ? tab : 'live',
    screen: params.get('screen') === 'detail' ? 'detail' : 'home',
    clock: clock && !Number.isNaN(clock.getTime()) ? clock : null,
  };
}

export function applyShotUrl(url: string): IosShot | null {
  const shot = parseShotUrl(url);
  if (!shot) return null;
  current = shot;
  listeners.forEach((listener) => listener());
  return shot;
}

export function getShot(): IosShot | null {
  return current;
}

export function shotClock(): Date | null {
  return current?.clock ?? null;
}

export function subscribeShot(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
