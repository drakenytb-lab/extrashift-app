import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { resolveSupabasePublicConfig } from '../config/supabasePublic';

const { url, anonKey } = resolveSupabasePublicConfig();

/** True only when both the URL and the anon key are blank. Fallbacks keep production on the real project. */
export const isDemoMode = url.length === 0 || anonKey.length === 0;

export const supabase: SupabaseClient | null = isDemoMode
  ? null
  : createClient(url, anonKey, {
      auth: {
        storage: AsyncStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
    });
