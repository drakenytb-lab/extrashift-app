/**
 * ExtraShift public brand and contact settings.
 *
 * PLACEHOLDER contacts — replace before any real launch.
 * The phone number and WhatsApp link are not live.
 * Nothing in this file is a real support line.
 */
export const brandConfig = {
  appName: 'Extra Shift',
  slug: 'extrashift',
  scheme: 'extrashift',
  bundleId: 'nl.extrashift.app',
  /** PLACEHOLDER email. Not a monitored inbox. */
  supportEmail: 'hello@extrashift.example',
  /** PLACEHOLDER phone in E.164. Not a real Extra Shift number. */
  supportPhoneE164: '+31000000000',
  /** PLACEHOLDER display phone. */
  supportPhoneDisplay: '+31 00 000 0000',
  /** PLACEHOLDER WhatsApp deep link. Replace the number before launch. */
  supportWhatsAppUrl: 'https://wa.me/31000000000',
  supportTelUrl: 'tel:+31000000000',
  supportMailto:
    'mailto:hello@extrashift.example?subject=Extra%20Shift%20company%20access',
  /** Charged to the company per worked hour. Workers are never charged. */
  platformFeePerHour: 4.9,
  /**
   * Prototype sign-in code. No email is sent and no password is stored.
   * Shown in the UI so reviewers can continue.
   */
  prototypeSignInCode: '000000',
} as const;
