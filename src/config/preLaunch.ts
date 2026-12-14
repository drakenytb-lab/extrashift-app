/**
 * Public preview until a recognised payroll or agency partner is signed.
 *
 * Defaults to ON, including the production web export, so extrashift.nl/app
 * stays a demo until this is turned off and the site is redeployed.
 *
 * Set EXPO_PUBLIC_PRE_LAUNCH to 0, false, or off at build time to go live.
 * Any other value, including an empty one, keeps the preview on.
 */
function readPreLaunch(): boolean {
  const raw = process.env.EXPO_PUBLIC_PRE_LAUNCH;
  if (raw == null || raw.trim() === '') return true;
  const value = raw.trim().toLowerCase();
  return value !== '0' && value !== 'false' && value !== 'off';
}

export const isPreLaunch = readPreLaunch();
