// Deploy: supabase functions deploy support-ai
// Secret (Supabase dashboard → Edge Functions → Secrets): OPENAI_API_KEY
// The app never reads this secret. If it is missing, the function returns the fallback line.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const KNOWLEDGE = `You are the Extra Shift support assistant.
Extra Shift is a matching platform in the Netherlands. It does not employ the worker.
Shifts are worked for an employer of record: an agency (for example Tempo-Team) or the company itself.
Each shift has a short contract. The first time, the worker signs a framework contract with name, phone, IBAN and BSN. Only the last 4 digits of the BSN are kept.
Pay: the company sets the hourly rate. The minimum is €14.99. The employer sets the money aside first.
The worker receives 90% as a wage advance to their IBAN right after the shift. The rest follows with payroll.
The net shown in the app is an estimate. Wage tax is withheld by the employer. Insurance sits with the employment contract.
Breaks are unpaid and set by the company. A shift cannot run longer than 12 hours.
Paid time starts when the worker can arrive, rounded up to the next quarter hour, and ends when the shift ends.
Cancellations: the worker should cancel in the app as early as possible. The shift then opens for someone else. A late cancel can affect reliability.
The employer of record is named on the contract. Extra Shift is only the platform and never the employer.
Answer in English by default. If the user writes Dutch, or the language field is nl, answer in Dutch.
Keep answers short and concrete. Do not invent phone numbers.`;

const FALLBACK_EN = 'AI assistant is coming soon, a live agent can help';
const FALLBACK_NL = 'De AI-assistent komt eraan. Een live medewerker kan je helpen.';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const body = (await req.json()) as { message?: string; language?: string };
    const message = (body.message || '').trim();
    const dutch = body.language === 'nl' || /\b(ik|niet|een|het|van|voor|graag|bedankt|alsjeblieft)\b/i.test(message);
    const key = Deno.env.get('OPENAI_API_KEY');
    if (!key || !message) {
      return Response.json({ reply: dutch ? FALLBACK_NL : FALLBACK_EN }, { headers: CORS });
    }
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.3,
        messages: [
          { role: 'system', content: KNOWLEDGE },
          { role: 'user', content: message },
        ],
      }),
    });
    if (!response.ok) {
      return Response.json({ reply: dutch ? FALLBACK_NL : FALLBACK_EN }, { headers: CORS });
    }
    const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const reply = payload.choices?.[0]?.message?.content?.trim() || (dutch ? FALLBACK_NL : FALLBACK_EN);
    return Response.json({ reply }, { headers: CORS });
  } catch {
    return Response.json({ reply: FALLBACK_EN }, { headers: CORS });
  }
});
