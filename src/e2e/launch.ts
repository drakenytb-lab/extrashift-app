import { Platform } from 'react-native';
import * as Device from 'expo-device';

export type E2eMode = 'welcome' | 'worker' | 'worker-live' | 'employer';

const MODES: E2eMode[] = ['welcome', 'worker', 'worker-live', 'employer'];

type Listener = () => void;

let current: E2eMode | null = null;
const listeners = new Set<Listener>();

/** Release simulator builds have `__DEV__ === false`, so gate on the device check instead. */
export function e2eSimulatorAllowed(): boolean {
  if (Platform.OS === 'web') return false;
  return Device.isDevice === false;
}

export function parseE2eMode(value: string | null | undefined): E2eMode | null {
  const clean = String(value ?? '').trim().toLowerCase();
  return MODES.includes(clean as E2eMode) ? (clean as E2eMode) : null;
}

export function parseE2eUrl(url: string | null | undefined): E2eMode | null {
  if (!url || !url.includes('://e2e')) return null;
  try {
    const parsed = new URL(url);
    return parseE2eMode(parsed.searchParams.get('mode'));
  } catch {
    const match = String(url).match(/[?&]mode=([^&]+)/i);
    return parseE2eMode(match?.[1] ? decodeURIComponent(match[1]) : null);
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function applyE2eMode(value: string | null | undefined): E2eMode | null {
  if (!e2eSimulatorAllowed()) return null;
  const mode = parseE2eMode(value);
  if (!mode) return null;
  current = mode;
  notify();
  return mode;
}

export function applyE2eUrl(url: string | null | undefined): E2eMode | null {
  if (!e2eSimulatorAllowed()) return null;
  const mode = parseE2eUrl(url);
  if (!mode) return null;
  current = mode;
  notify();
  return mode;
}

export function getE2eMode(): E2eMode | null {
  return current;
}

export function subscribeE2eMode(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
