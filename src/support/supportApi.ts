import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabaseClient';
import { answerQuestion, isCannedFallback, languageOfMessage } from './localAssistant';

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

const FALLBACK_EN = 'AI assistant is coming soon, a live agent can help';
const FALLBACK_NL = 'De AI-assistent komt eraan. Een live medewerker kan je helpen.';

export function isOwnerEmail(email: string | undefined | null): boolean {
  return (email || '').trim().toLowerCase() === OWNER_EMAIL;
}

export function fallbackReply(language: SupportLang): string {
  return language === 'nl' ? FALLBACK_NL : FALLBACK_EN;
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
    messages: [],
  };
  if (supabase) {
    const { data, error } = await supabase
      .from('support_conversations')
      .insert({
        user_email: input.email || token,
        user_name: input.name,
        client_token: token,
        kind: input.kind,
        language: input.language,
        status: 'open',
      })
      .select('*')
      .single();
    if (!error && data) return rowToConversation(data as Record<string, unknown>, []);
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
  const lang = languageOfMessage(message, language);
  const local = answerQuestion(message, lang);
  if (!supabase) return local;
  try {
    const { data, error } = await supabase.functions.invoke('support-ai', {
      body: { message, language: lang },
    });
    const reply = !error && data && typeof (data as { reply?: string }).reply === 'string'
      ? (data as { reply: string }).reply
      : '';
    if (!reply || isCannedFallback(reply)) return local;
    return reply;
  } catch {
    return local;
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
