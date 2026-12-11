/** Initials taken from the company name, so the badge matches that name. */
export function initialsFromName(name: string): string {
  const parts = name
    .trim()
    .split(/[\s-]+/)
    .map((part) => part.replace(/[^A-Za-z0-9]/g, ''))
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  const word = parts[0] ?? '';
  const caps = word.match(/[A-Z]/g);
  if (caps && caps.length >= 2) return `${caps[0]}${caps[1]}`;
  return word.slice(0, 2).toUpperCase();
}
