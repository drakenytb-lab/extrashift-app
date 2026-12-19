import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabaseClient';

export const OAUTH_REDIRECT = 'extrashift://auth/callback';

export type OAuthResult =
  | { ok: true; email: string; fullName: string }
  | { ok: false; cancelled?: boolean; message: string };

function paramsFromUrl(url: string): URLSearchParams {
  const hash = url.includes('#') ? url.slice(url.indexOf('#') + 1) : '';
  const query = url.includes('?') ? url.slice(url.indexOf('?') + 1).split('#')[0] : '';
  return new URLSearchParams(hash || query);
}

async function sessionFromRedirect(url: string): Promise<OAuthResult> {
  if (!supabase) {
    return { ok: false, message: 'Sign-in is not available right now.' };
  }
  const params = paramsFromUrl(url);
  const errorDescription = params.get('error_description') || params.get('error');
  if (errorDescription) {
    return { ok: false, message: errorDescription.replace(/\+/g, ' ') };
  }
  const code = params.get('code');
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.session?.user) {
      return { ok: false, message: error?.message || 'Could not finish sign-in.' };
    }
    return {
      ok: true,
      email: data.session.user.email || '',
      fullName: String(data.session.user.user_metadata?.full_name || data.session.user.user_metadata?.name || ''),
    };
  }
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (!access_token || !refresh_token) {
    return { ok: false, message: 'Sign-in did not return a session.' };
  }
  const { data, error } = await supabase.auth.setSession({ access_token, refresh_token });
  if (error || !data.session?.user) {
    return { ok: false, message: error?.message || 'Could not finish sign-in.' };
  }
  return {
    ok: true,
    email: data.session.user.email || '',
    fullName: String(data.session.user.user_metadata?.full_name || data.session.user.user_metadata?.name || ''),
  };
}

async function signInWithProvider(provider: 'google' | 'apple', language: string): Promise<OAuthResult> {
  const nl = language === 'nl';
  if (!supabase) {
    return {
      ok: false,
      message: nl ? 'Inloggen is nu niet beschikbaar.' : 'Sign-in is not available right now.',
    };
  }
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: OAUTH_REDIRECT,
        skipBrowserRedirect: true,
      },
    });
    if (error || !data.url) {
      const disabled = /provider is not enabled|unsupported provider/i.test(error?.message || '');
      return {
        ok: false,
        message: disabled
          ? nl
            ? `${provider === 'google' ? 'Google' : 'Apple'} inloggen is nog niet ingeschakeld. Gebruik je e-mail.`
            : `${provider === 'google' ? 'Google' : 'Apple'} sign-in is not enabled yet. Use your email.`
          : error?.message || (nl ? 'Inloggen is mislukt. Probeer het opnieuw.' : 'Sign-in failed. Try again.'),
      };
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.assign(data.url);
      return { ok: false, cancelled: true, message: '' };
    }
    const result = await WebBrowser.openAuthSessionAsync(data.url, OAUTH_REDIRECT);
    if (result.type !== 'success' || !('url' in result) || !result.url) {
      return { ok: false, cancelled: true, message: '' };
    }
    return sessionFromRedirect(result.url);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    return {
      ok: false,
      message: nl
        ? 'Inloggen is mislukt. Gebruik je e-mail of probeer het later opnieuw.'
        : message || 'Sign-in failed. Use your email or try again later.',
    };
  }
}

export function signInWithGoogle(language: string): Promise<OAuthResult> {
  return signInWithProvider('google', language);
}

export async function signInWithApple(language: string): Promise<OAuthResult> {
  const nl = language === 'nl';
  if (Platform.OS === 'ios') {
    try {
      const AppleAuthentication = await import('expo-apple-authentication');
      const available = await AppleAuthentication.isAvailableAsync();
      if (available && supabase) {
        const credential = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
        });
        if (!credential.identityToken) {
          return {
            ok: false,
            message: nl ? 'Apple gaf geen inlogtoken. Gebruik je e-mail.' : 'Apple did not return a sign-in token. Use your email.',
          };
        }
        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: 'apple',
          token: credential.identityToken,
        });
        if (error || !data.session?.user) {
          return signInWithProvider('apple', language);
        }
        const appleName = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(' ');
        return {
          ok: true,
          email: data.session.user.email || credential.email || '',
          fullName: appleName || String(data.session.user.user_metadata?.full_name || ''),
        };
      }
    } catch (error) {
      const code = typeof error === 'object' && error && 'code' in error ? String((error as { code?: string }).code) : '';
      if (code === 'ERR_REQUEST_CANCELED') {
        return { ok: false, cancelled: true, message: '' };
      }
      // Sideloadly builds have no Sign in with Apple entitlement. Fall through to OAuth.
    }
  }
  return signInWithProvider('apple', language);
}
