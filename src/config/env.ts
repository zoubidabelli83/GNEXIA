/**
 * Client-safe environment configuration.
 * Only VITE_-prefixed public values may ever be referenced here.
 */
function normalizeApiBaseUrl(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '/api';
  return trimmed.replace(/\/+$/, '') || '/api';
}

export const clientEnv = {
  appName: 'GNEXIA',
  apiBaseUrl: normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
  defaultLocale: 'en' as const,
};
