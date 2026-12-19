import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

export const PERSONA_TEMPLATE_ID = 'itmpl_Ax4JvkTDiDFpFA51Fp6okRmZEAzo5r';
export const PERSONA_ENVIRONMENT_ID = 'env_Ax4JvkTJeWNA7C5m5BdFSucjT1KBdS';
export const PERSONA_REDIRECT = 'extrashift://verification-complete';

export function personaInquiryUrl(referenceId: string): string {
  const params = new URLSearchParams({
    'inquiry-template-id': PERSONA_TEMPLATE_ID,
    'environment-id': PERSONA_ENVIRONMENT_ID,
    'reference-id': referenceId,
    'redirect-uri': PERSONA_REDIRECT,
  });
  return `https://inquiry.withpersona.com/verify?${params.toString()}`;
}

export type PersonaRedirect = {
  inquiryId: string;
  referenceId: string;
  status: string;
};

export function parsePersonaRedirect(url: string): PersonaRedirect | null {
  if (!url.includes('verification-complete')) return null;
  try {
    const parsed = new URL(url);
    const inquiryId = parsed.searchParams.get('inquiry-id') || parsed.searchParams.get('inquiry_id') || '';
    const referenceId = parsed.searchParams.get('reference-id') || parsed.searchParams.get('reference_id') || '';
    const status = parsed.searchParams.get('status') || '';
    if (!inquiryId && !status) return null;
    return { inquiryId, referenceId, status };
  } catch {
    return null;
  }
}

export async function openPersonaInquiry(referenceId: string): Promise<PersonaRedirect | null> {
  const url = personaInquiryUrl(referenceId);
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return null;
  }
  const result = await WebBrowser.openAuthSessionAsync(url, PERSONA_REDIRECT);
  if (result.type === 'success' && result.url) return parsePersonaRedirect(result.url);
  return null;
}
