import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabaseClient';

export const OWNER_EMAIL = 'owner@extrashift.app';
/** Supabase secret the Edge Function reads. Never put this value in the app. */
export const AI_SECRET_NAME = 'OPENAI_API_KEY';

export type SupportKind = 'ai' | 'agent';
export type SupportLang = 'en' | 'nl';

export type SupportMessage = {
  id: string;
  conversationId: string;
  sender: 'user' | 'ai' | 'agent';
  body: string;
  createdAt: string;
};

export type SupportConversation = {
  id: string;
  userEmail: string;
  userName: string;
  kind: SupportKind;
  language: SupportLang;
  status: 'open' | 'closed';
  createdAt: string;
  messages: SupportMessage[];
};

const TOKEN_KEY = 'extrashift_support_token_v1';
const LOCAL_KEY = 'extrashift_support_local_v1';

const GREETING_EN = 'Hello. I can help with shifts, contracts, pay, the 90% advance, your IBAN, verification and cancellations.';

export function isOwnerEmail(email: string | undefined | null): boolean {
  return (email || '').trim().toLowerCase() === OWNER_EMAIL;
}

export function assistantGreeting(): string {
  return GREETING_EN;
}

function wantsDutch(message: string): boolean {
  return /\b(ik|niet|een|het|van|voor|graag|bedankt|hoe|wat|waarom|mijn|jullie|alsjeblieft|shift|salaris|loon|annuleren)\b/i.test(message);
}

/** Answers without a model. A hosted model needs OPENAI_API_KEY on the support-ai function. */
export function localAssistantReply(message: string): string {
  const nl = wantsDutch(message);
  const text = message.toLowerCase();
  if (/iban|bank/.test(text)) {
    return nl
      ? 'Je vult je IBAN in bij registratie. Daarna wijzig je hem via de IBAN-rij. Dat is een verzoek dat Extra Shift goedkeurt, en de rekening moet op dezelfde naam staan.'
      : 'You add your IBAN when you register. After that, change it from the IBAN row. That is a request Extra Shift approves, and the account must be in the same name.';
  }
  if (/cancel|annul/.test(text)) {
    return nl
      ? 'Annuleer via de shift waar je je voor hebt aangemeld, voordat die begint. Is de shift al begonnen, schrijf dan naar info@extrashift.nl.'
      : 'Cancel from the shift you joined, before it starts. If it has already started, email info@extrashift.nl.';
  }
  if (/verif|bsn|ident|id\b|paspoort|document/.test(text)) {
    return nl
      ? 'Verificatie is verplicht voordat je een shift boekt. Rond ID en selfie af met Persona. Een BSN vragen we niet bij aanmelding.'
      : 'Verification is required before you book a shift. Complete ID and selfie with Persona. A BSN is not collected at sign-up.';
  }
  if (/pay|loon|salaris|netto|instant|voorschot|90/.test(text)) {
    return nl
      ? 'Netto is een schatting na loonbelasting. Direct is 90% daarvan, als loonvoorschot. De andere 10% volgt met de loonstrook. De Extra Shift-fee is €0,00.'
      : 'Net is an estimate after wage tax. Instant is 90% of that net, paid as a wage advance. The other 10% follows with the payslip. The Extra Shift fee is €0,00.';
  }
  if (/contract|verzek|belasting|tax|insur/.test(text)) {
    return nl
      ? 'Elke shift heeft een contract. Je werkt voor het bedrijf of het bureau op het contract. Loonbelasting wordt ingehouden en de verzekering hoort bij het dienstverband.'
      : 'Every shift comes with a contract. You work for the company or the agency on that contract. Wage tax is withheld and insurance sits with the employment.';
  }
  if (/contact|support|mail|email|agent/.test(text)) {
    return nl
      ? 'Je bereikt ES Support hier, of via info@extrashift.nl. Een live medewerker is er niet altijd. Je kunt een bericht achterlaten.'
      : 'You can reach ES Support here, or at info@extrashift.nl. A live agent is not always online. You can leave a message.';
  }
  return nl
    ? 'Ik help met shifts, het contract, betaling en het voorschot van 90%, je IBAN, verificatie en annuleren. Waar gaat het om?'
    : 'I can help with shifts, the contract, pay and the 90% advance, your IBAN, verification and cancellations. What do you need?';
}

export function fallbackReply(language: SupportLang): string {
  return language === 'nl'
    ? 'Ik help met shifts, het contract, betaling en het voorschot van 90%, je IBAN, verificatie en annuleren.'
    : GREETING_EN;
}

async function clientToken(): Promise<string> {
  const existing = await AsyncStorage.getItem(TOKEN_KEY);
  if (existing) return existing;
  const next = `es-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  await AsyncStorage.setItem(TOKEN_KEY, next);
  return next;
}

async function readLocal(): Promise<SupportConversation[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_KEY);
    const parsed = raw ? (JSON.parse(raw) as SupportConversation[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeLocal(list: SupportConversation[]): Promise<void> {
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(list));
}

function rowToConversation(row: Record<string, unknown>, messages: SupportMessage[]): SupportConversation {
  return {
    id: String(row.id),
    userEmail: String(row.user_email || ''),
    userName: String(row.user_name || ''),
    kind: row.kind === 'agent' ? 'agent' : 'ai',
    language: row.language === 'nl' ? 'nl' : 'en',
    status: row.status === 'closed' ? 'closed' : 'open',
    createdAt: String(row.created_at),
    messages,
  };
}

function rowToMessage(row: Record<string, unknown>): SupportMessage {
  const sender = row.sender === 'ai' || row.sender === 'agent' ? row.sender : 'user';
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    sender,
    body: String(row.body || ''),
    createdAt: String(row.created_at),
  };
}

export async function loadMyConversations(email: string): Promise<SupportConversation[]> {
  const token = await clientToken();
  if (supabase) {
    const { data, error } = await supabase
      .from('support_conversations')
      .select('*')
      .or(`client_token.eq.${token},user_email.eq.${email}`)
      .order('created_at', { ascending: false });
    if (!error && data) {
      const ids = data.map((row) => row.id as string);
      const { data: msgs } = ids.length
        ? await supabase.from('support_messages').select('*').in('conversation_id', ids).order('created_at', { ascending: true })
        : { data: [] };
      const grouped = new Map<string, SupportMessage[]>();
      for (const row of msgs || []) {
        const message = rowToMessage(row as Record<string, unknown>);
        const list = grouped.get(message.conversationId) || [];
        list.push(message);
        grouped.set(message.conversationId, list);
      }
      return data.map((row) => rowToConversation(row as Record<string, unknown>, grouped.get(String(row.id)) || []));
    }
  }
  const local = await readLocal();
  return local.filter((item) => item.userEmail === email || item.userEmail === token);
}

export async function openPinned(input: {
  email: string;
  name: string;
  kind: SupportKind;
  language: SupportLang;
}): Promise<SupportConversation> {
  const existing = (await loadMyConversations(input.email)).find((item) => item.kind === input.kind);
  if (existing) return existing;
  return createConversation(input);
}

export async function createConversation(input: {
  email: string;
  name: string;
  kind: SupportKind;
  language: SupportLang;
}): Promise<SupportConversation> {
  const token = await clientToken();
  const draft: SupportConversation = {
    id: `local-${Date.now()}`,
    userEmail: input.email || token,
    userName: input.name,
    kind: input.kind,
    language: input.language,
    status: 'open',
    createdAt: new Date().toISOString(),
    messages: input.kind === 'ai'
      ? [{
          id: `greet-${Date.now()}`,
          conversationId: 'pending',
          sender: 'ai' as const,
          body: GREETING_EN,
          createdAt: new Date().toISOString(),
        }]
      : [{
          id: `intro-${Date.now()}`,
          conversationId: 'pending',
          sender: 'agent' as const,
          body: 'Hello. Tell us what you need and we will keep the message. An agent replies when someone is free.',
          createdAt: new Date().toISOString(),
        }],
  };
  draft.messages = draft.messages.map((message) => ({ ...message, conversationId: draft.id }));
  if (supabase) {
    const { data: auth } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('support_conversations')
      .insert({
        user_id: auth.user?.id ?? null,
        user_email: input.email || token,
        user_name: input.name,
        client_token: token,
        kind: input.kind,
        language: input.language,
        status: 'open',
      })
      .select('*')
      .single();
    if (!error && data) {
      const created = rowToConversation(data as Record<string, unknown>, []);
      return {
        ...created,
        messages: draft.messages.map((message) => ({ ...message, conversationId: created.id })),
      };
    }
  }
  const local = await readLocal();
  await writeLocal([draft, ...local]);
  return draft;
}

export async function sendUserMessage(conversation: SupportConversation, body: string): Promise<SupportMessage> {
  const message: SupportMessage = {
    id: `m-${Date.now()}`,
    conversationId: conversation.id,
    sender: 'user',
    body,
    createdAt: new Date().toISOString(),
  };
  if (supabase && !conversation.id.startsWith('local-')) {
    const { data, error } = await supabase
      .from('support_messages')
      .insert({ conversation_id: conversation.id, sender: 'user', body })
      .select('*')
      .single();
    if (!error && data) return rowToMessage(data as Record<string, unknown>);
  }
  const local = await readLocal();
  await writeLocal(
    local.map((item) => (item.id === conversation.id ? { ...item, messages: [...item.messages, message] } : item))
  );
  return message;
}

export async function askAssistant(message: string, language: SupportLang): Promise<string> {
  const spoken: SupportLang = wantsDutch(message) ? 'nl' : 'en';
  if (!supabase) return localAssistantReply(message);
  try {
    const { data, error } = await supabase.functions.invoke('support-ai', {
      body: { message, language: spoken },
    });
    if (error || !data || typeof (data as { reply?: string }).reply !== 'string') return localAssistantReply(message);
    const reply = (data as { reply: string }).reply;
    if (/komt eraan|coming soon/i.test(reply)) return localAssistantReply(message);
    return reply;
  } catch {
    return localAssistantReply(message);
  }
}

export async function storeReply(conversation: SupportConversation, sender: 'ai' | 'agent', body: string): Promise<void> {
  if (supabase && !conversation.id.startsWith('local-')) {
    await supabase.from('support_messages').insert({ conversation_id: conversation.id, sender, body });
    return;
  }
  const local = await readLocal();
  const message: SupportMessage = {
    id: `m-${Date.now()}`,
    conversationId: conversation.id,
    sender,
    body,
    createdAt: new Date().toISOString(),
  };
  await writeLocal(
    local.map((item) => (item.id === conversation.id ? { ...item, messages: [...item.messages, message] } : item))
  );
}

export async function loadAgentQueue(): Promise<SupportConversation[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('support_conversations')
      .select('*')
      .eq('kind', 'agent')
      .eq('status', 'open')
      .order('created_at', { ascending: true });
    if (!error && data) {
      const ids = data.map((row) => row.id as string);
      const { data: msgs } = ids.length
        ? await supabase.from('support_messages').select('*').in('conversation_id', ids).order('created_at', { ascending: true })
        : { data: [] };
      const grouped = new Map<string, SupportMessage[]>();
      for (const row of msgs || []) {
        const message = rowToMessage(row as Record<string, unknown>);
        const list = grouped.get(message.conversationId) || [];
        list.push(message);
        grouped.set(message.conversationId, list);
      }
      return data.map((row) => rowToConversation(row as Record<string, unknown>, grouped.get(String(row.id)) || []));
    }
  }
  const local = await readLocal();
  return local
    .filter((item) => item.kind === 'agent' && item.status === 'open')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function queuePosition(queue: SupportConversation[], conversationId: string): number {
  const index = queue.findIndex((item) => item.id === conversationId);
  return index < 0 ? queue.length + 1 : index + 1;
}

export function subscribeSupport(onChange: () => void): () => void {
  const client = supabase;
  if (!client) return () => {};
  const channel = client
    .channel('support-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'support_messages' }, () => onChange())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'support_conversations' }, () => onChange())
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}
