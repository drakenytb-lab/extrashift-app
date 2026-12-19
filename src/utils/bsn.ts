/** Official Dutch BSN 11-proef. */
export function isValidBsn(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (!/^\d{9}$/.test(digits) || digits === '000000000') return false;
  const d = digits.split('').map(Number);
  const sum = 9 * d[0] + 8 * d[1] + 7 * d[2] + 6 * d[3] + 5 * d[4] + 4 * d[5] + 3 * d[6] + 2 * d[7] - 1 * d[8];
  return sum % 11 === 0;
}
