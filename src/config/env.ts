/**
 * Client-safe environment configuration.
 * Only VITE_-prefixed public values may ever be referenced here.
 */
export const clientEnv = {
  appName: 'GNEXIA',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  defaultLocale: 'en' as const,
};
