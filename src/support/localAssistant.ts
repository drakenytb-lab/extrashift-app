/**
 * On-device answers for the support assistant.
 * A hosted model is used when the support-ai function has OPENAI_API_KEY.
 * This replies in the language of the user's message so the chat still works without that key.
 */

export type AssistantLang = 'en' | 'nl';

const CANNED = new Set([
  'AI assistant is coming soon, a live agent can help',
  'De AI-assistent komt eraan. Een live medewerker kan je helpen.',
]);

export function isCannedFallback(reply: string): boolean {
  return CANNED.has(reply.trim());
}

/** Dutch only when the message is actually Dutch. The word "shift" is used in both languages. */
export function languageOfMessage(message: string, appLanguage: AssistantLang): AssistantLang {
  const text = message.trim();
  if (!text) return appLanguage;
  const dutch =
    /[ëï]|(\b(ik|jij|je|niet|een|het|de|van|voor|graag|bedankt|alsjeblieft|hoe|wat|waarom|wanneer|werk|salaris|betaal|betaling|contract|verzekering|belasting|ploeg|dienst)\b)/i.test(
      text
    );
  const english = /\b(what|how|why|when|where|the|is|are|do|does|can|please|pay|paid|contract|shift|insurance|tax)\b/i.test(
    text
  );
  if (dutch && !english) return 'nl';
  if (english && !dutch) return 'en';
  if (dutch && english) {
    const dutchHits = text.match(/\b(ik|niet|een|het|van|voor|graag|hoe|wat|waarom)\b/gi)?.length ?? 0;
    const englishHits = text.match(/\b(what|how|why|the|is|are|do|can|please)\b/gi)?.length ?? 0;
    if (dutchHits > englishHits) return 'nl';
    if (englishHits > dutchHits) return 'en';
  }
  return appLanguage === 'nl' && dutch ? 'nl' : 'en';
}

export function greeting(name: string): string {
  const who = name.trim().split(/\s+/)[0];
  const hello = who ? `Hi ${who}` : 'Hi';
  return `${hello}! I'm the Extra Shift assistant. Ask me about shifts, pay, contracts, your IBAN or verification. I answer in English, and in Dutch when you write in Dutch.`;
}

export function answerQuestion(message: string, appLanguage: AssistantLang): string {
  const lang = languageOfMessage(message, appLanguage);
  const q = message.toLowerCase();
  const nl = lang === 'nl';

  const hit = (words: string[]) => words.some((word) => q.includes(word));

  if (hit(['what is extra shift', 'wat is extra shift', 'who are you', 'wie ben', 'about extra'])) {
    return nl
      ? 'Extra Shift is het platform van Catalin Marian (eenmanszaak, KVK 42249586) in Tilburg. Je werkt voor het bedrijf of het bureau op het contract, niet voor Extra Shift. De app is gratis voor werkenden. Mail: info@extrashift.nl.'
      : 'Extra Shift is Catalin Marian’s platform (sole proprietorship, KVK 42249586) in Tilburg. You work for the company or the agency named on the contract, not for Extra Shift. The app is free for workers. Email: info@extrashift.nl.';
  }
  if (hit(['pay', 'paid', 'wage', 'salary', 'netto', 'net', 'instant', 'advance', 'voorschot', 'salaris', 'betaal', 'loon', 'fee'])) {
    return nl
      ? 'Het bedrag “netto” is een schatting na loonbelasting. Direct na de shift krijg je 90% daarvan als loonvoorschot op je IBAN. De rest volgt met de loonstrook. Extra Shift houdt €0 in — het verschil is geen fee.'
      : 'The “net” amount is an estimate after wage tax. Right after the shift you receive 90% of that net as a wage advance on your IBAN. The rest follows with payroll. Extra Shift keeps €0 — the gap is not a fee.';
  }
  if (hit(['contract', 'employ', 'employer', 'werkgever', 'verzeker', 'insurance', 'tax', 'belasting'])) {
    return nl
      ? 'Elke shift heeft een kort contract. Extra Shift is het platform, niet je werkgever. De werkgever houdt loonbelasting in. Verzekering hoort bij het arbeidscontract. Verificatie van je ID kun je vooraf doen, maar het is niet verplicht om een shift te bekijken.'
      : 'Every shift has a short contract. Extra Shift is the platform, not your employer. The employer withholds wage tax. Insurance sits with the employment contract. You can verify your ID in advance, and it is optional before you look at a shift.';
  }
  if (hit(['iban', 'bank', 'rekening'])) {
    return nl
      ? 'Je IBAN vraag je bij het aanmelden. Later wijzig je hem alleen via de IBAN-rij. Dat wordt een verzoek dat wij goedkeuren, en de rekening moet op dezelfde naam staan als jij.'
      : 'You add your IBAN when you sign up. Later you change it only from the IBAN row. That becomes a request we approve, and the account must be in the same name as you.';
  }
  if (hit(['bsn', 'identity', 'id ', 'verif', 'passport', 'paspoort', 'document'])) {
    return nl
      ? 'Er is één verificatie. Je kunt die vooraf doen, en hij is optioneel. Als hij af is, zie je een badge. We bewaren geen volledig BSN, alleen wat nodig is voor het contract, en een foto van je ID blijft op dit toestel.'
      : 'There is one verification. You can do it in advance, and it is optional. When it is done you get a badge. We do not keep a full BSN, only what the contract needs, and the ID photo stays on this phone.';
  }
  if (hit(['cancel', 'annul', 'afzeg'])) {
    return nl
      ? 'Zeg een shift zo vroeg mogelijk af in de app. De plek gaat dan weer open. Heel laat afzeggen kan je betrouwbaarheid raken.'
      : 'Cancel a shift in the app as early as you can. The spot opens for someone else. A very late cancel can affect your reliability.';
  }
  if (hit(['language', 'taal', 'dutch', 'nederlands', 'english', 'engels'])) {
    return nl
      ? 'De app is in het Engels en het Nederlands. Kies de taal met de vlag bovenaan. Ik antwoord in de taal waarin je schrijft.'
      : 'The app is in English and Dutch. Change it with the flag at the top. I answer in the language you write in.';
  }
  if (hit(['jump', 'join', 'meedoen', 'aanmeld'])) {
    return nl
      ? 'Jump in laat je de shift tekenen en meedoen. ID-verificatie is optioneel en kun je ook later doen via Profiel.'
      : 'Jump in lets you sign the shift and join. ID verification is optional and you can also do it later from Profile.';
  }
  if (hit(['help', 'contact', 'mail', 'email', 'support', 'hulp'])) {
    return nl
      ? 'Mail ons op info@extrashift.nl. Een live medewerker is er niet altijd. Laat dan een bericht achter of kom later terug. Extra Shift, Aphroditestraat 35, 5047 TW Tilburg.'
      : 'Email us at info@extrashift.nl. A live person is not always online. Leave a message or come back later. Extra Shift, Aphroditestraat 35, 5047 TW Tilburg.';
  }
  if (hit(['hello', 'hi', 'hey', 'hoi', 'hallo', 'goedemorgen', 'goedemiddag'])) {
    return nl
      ? 'Hoi! Waar kan ik je mee helpen: shifts, betaling, contract of je IBAN?'
      : 'Hi! What can I help with: shifts, pay, a contract, or your IBAN?';
  }

  return nl
    ? 'Ik help je met shifts, de 90% voorschotbetaling, contracten, IBAN en verificatie. Extra Shift is het platform, niet je werkgever. Mail info@extrashift.nl als je een mens nodig hebt.'
    : 'I can help with shifts, the 90% wage advance, contracts, your IBAN and verification. Extra Shift is the platform, not your employer. Email info@extrashift.nl if you need a person.';
}
