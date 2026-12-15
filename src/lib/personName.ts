/** First name for greetings. Stored copy still says "Alex" in older chats. */
export function firstName(fullName: string | undefined | null): string {
  const part = (fullName || '').trim().split(/\s+/).filter(Boolean)[0];
  return part || '';
}

export function withPersonName(text: string, fullName: string | undefined | null): string {
  const name = firstName(fullName) || 'there';
  return text.replace(/\{name\}/g, name).replace(/\bAlex\b/g, name);
}

/** Catalin's account was stored with an extra surname. */
export function correctedFullName(fullName: string, email: string): string {
  const clean = fullName.trim().replace(/\s+/g, ' ');
  const mail = email.trim().toLowerCase();
  if (/^catalin marian hai$/i.test(clean) || mail === 'drakenytb@gmail.com') {
    return 'Catalin Marian';
  }
  return clean;
}
