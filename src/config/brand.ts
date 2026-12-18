/** Extra Shift public brand and contact settings. */
export const brandConfig = {
  appName: 'Extra Shift',
  slug: 'extrashift',
  scheme: 'extrashift',
  bundleId: 'nl.extrashift.app',
  supportEmail: 'info@extrashift.nl',
  supportMailto: 'mailto:info@extrashift.nl?subject=Extra%20Shift',
  /** Charged to the company per worked hour. Workers are never charged. */
  platformFeePerHour: 4.9,
  /** Kept for local account fixtures. Never shown in the interface. */
  prototypeSignInCode: '000000',
} as const;
