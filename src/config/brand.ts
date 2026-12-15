/**
 * Extra Shift public brand and contact settings.
 * Support is email only. No phone number and no WhatsApp are shown in the app.
 */
export const brandConfig = {
  appName: 'Extra Shift',
  slug: 'extrashift',
  scheme: 'extrashift',
  bundleId: 'nl.extrashift.app',
  legalName: 'Extra Shift',
  legalForm: 'eenmanszaak of Catalin Marian',
  ownerName: 'Catalin Marian',
  kvk: '42249586',
  branchNumber: '000067574289',
  address: 'Aphroditestraat 35',
  postcode: '5047TW',
  city: 'Tilburg',
  activity: 'Software ontwikkeling',
  site: 'https://extrashift.nl',
  supportEmail: 'info@extrashift.nl',
  supportMailto: 'mailto:info@extrashift.nl?subject=Extra%20Shift%20support',
  /** Charged to the company per worked hour. Workers are never charged. */
  platformFeePerHour: 4.9,
  /**
   * Prototype sign-in code. No email is sent and no password is stored.
   * Shown in the UI so reviewers can continue.
   */
  prototypeSignInCode: '000000',
} as const;
