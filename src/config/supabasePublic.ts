/**
 * Public Supabase client settings.
 * The anon key is meant to ship in the app. Row-level security is what protects data.
 * Env vars override these when a build sets them (local .env or GitHub Actions secrets).
 */
export const SUPABASE_URL_FALLBACK = 'https://jzmykfzmsispzndrqxhr.supabase.co';

export const SUPABASE_ANON_KEY_FALLBACK =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp6bXlrZnptc2lzcHpuZHJxeGhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTM4MzEsImV4cCI6MjExMjQ4OTgzMX0.PJZbLAdlCNsW9vGcvrTqAWReNmImwq1syNrSA39vMG4';

export function resolveSupabasePublicConfig(): { url: string; anonKey: string } {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || SUPABASE_URL_FALLBACK;
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() || SUPABASE_ANON_KEY_FALLBACK;
  return { url, anonKey };
}
