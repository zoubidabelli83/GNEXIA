/**
 * Client-safe environment configuration.
 * Only VITE_-prefixed public values may ever be referenced here.
 */
function normalizeApiBaseUrl(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '/api';
  const normalized = trimmed.replace(/\/+$/, '') || '/api';

  // Relative API paths are always safe as-is.
  if (normalized.startsWith('/')) {
    return normalized;
  }

  // Guard against a misconfigured VITE_API_BASE_URL pointing to the static
  // Vercel frontend (which has no Express backend) or to the current origin root.
  try {
    const target = new URL(normalized);
    if (typeof window !== 'undefined') {
      const currentHost = window.location.hostname;
      const isCoHostedOrigin =
        currentHost === 'gnexia.ai.studio' ||
        currentHost === 'localhost' ||
        currentHost === '127.0.0.1' ||
        currentHost.endsWith('.run.app');
      const pointsToStaticVercelFrontend =
        target.hostname === 'gnexia.vercel.app' || target.hostname.endsWith('.vercel.app');
      const pointsToCurrentRootWithoutApi =
        target.origin === window.location.origin &&
        (target.pathname === '' || target.pathname === '/');

      if (pointsToCurrentRootWithoutApi || (isCoHostedOrigin && pointsToStaticVercelFrontend)) {
        return '/api';
      }
    }
  } catch {
    return '/api';
  }

  return normalized;
}

export const clientEnv = {
  appName: 'GNEXIA',
  apiBaseUrl: normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
  defaultLocale: 'en' as const,
};
