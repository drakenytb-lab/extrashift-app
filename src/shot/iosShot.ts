export type ShotTab = 'live' | 'asap' | 'full';

export type ShotScreen = 'home' | 'detail' | 'scrolled' | 'pay' | 'drag' | 'filters' | 'location' | 'notes' | 'note' | 'profile' | 'mcd' | 'mcd-detail' | 'id-detail' | 'travel' | 'messages' | 'money' | 'money-sheet' | 'payouts' | 'empty' | 'chat' | 'company' | 'login' | 'details' | 'country' | 'contract' | 'home-bottom' | 'identity' | 'verify-progress';

export type IosShot = {
  tab: ShotTab;
  screen: ShotScreen;
  clock: Date | null;
};

type Listener = () => void;

let current: IosShot | null = null;
const listeners = new Set<Listener>();

function isTab(value: string | null): value is ShotTab {
  return value === 'live' || value === 'asap' || value === 'full';
}

function screenOf(value: string | null): ShotScreen {
  if (
    value === 'detail' ||
    value === 'scrolled' ||
    value === 'pay' ||
    value === 'drag' ||
    value === 'filters' ||
    value === 'location' ||
    value === 'notes' ||
    value === 'note' ||
    value === 'profile' ||
    value === 'mcd' ||
    value === 'mcd-detail' ||
    value === 'id-detail' ||
    value === 'travel' ||
    value === 'messages' ||
    value === 'money' ||
    value === 'money-sheet' ||
    value === 'payouts' ||
    value === 'empty' ||
    value === 'chat' ||
    value === 'company' ||
    value === 'login' ||
    value === 'details' ||
    value === 'country' ||
    value === 'contract' ||
    value === 'home-bottom' ||
    value === 'identity' ||
    value === 'verify-progress'
  ) {
    return value;
  }
  return 'home';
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
    screen: screenOf(params.get('screen')),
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
