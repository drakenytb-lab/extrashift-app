export type E2eMode = 'welcome' | 'worker' | 'worker-live' | 'employer';

const MODES: E2eMode[] = ['welcome', 'worker', 'worker-live', 'employer'];

let current: E2eMode | null = null;

export function parseE2eMode(value: string | null | undefined): E2eMode | null {
  const clean = String(value ?? '').trim().toLowerCase();
  return MODES.includes(clean as E2eMode) ? (clean as E2eMode) : null;
}

export function applyE2eMode(value: string | null | undefined): E2eMode | null {
  current = parseE2eMode(value);
  return current;
}

export function getE2eMode(): E2eMode | null {
  return current;
}
