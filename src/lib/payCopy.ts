/** Same pay words on Home, the shift page and the pay sheet. */

export type PayParts = {
  rate: number;
  net: number;
  instant: number;
  rest: number;
};

export type PayWords = {
  net: string;
  instant: string;
  rateLine: string;
  why: string;
};

function euro(amount: number, digits = 0): string {
  if (digits === 0 && Number.isInteger(amount)) return `€${amount}`;
  return `€${amount.toFixed(digits).replace('.', ',')}`;
}

/**
 * Instant pay is 90% of the estimated net, paid as a wage advance.
 * The rest follows with payroll. Extra Shift does not take a fee (Money shows €0,00).
 */
export function payWords(parts: PayParts, language: string): PayWords {
  const nl = language === 'nl';
  const rate = euro(parts.rate, 2);
  const net = euro(parts.net);
  const instant = euro(parts.instant);
  const rest = euro(parts.rest);
  return {
    net: nl ? `${net} netto` : `${net} net`,
    instant: nl ? `${instant} direct na de shift` : `${instant} instant after shift`,
    rateLine: nl
      ? `${rate} / u · ${instant} direct na de shift`
      : `${rate} / h · ${instant} instant after shift`,
    why: nl
      ? `${instant} is 90% van het geschatte netto, als loonvoorschot. De overige ${rest} volgt met de loonstrook. Extra Shift rekent €0 fee.`
      : `${instant} is 90% of the estimated net, paid as a wage advance. The other ${rest} follows with payroll. Extra Shift charges a €0 fee.`,
  };
}
