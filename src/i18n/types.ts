import type { SupportedLocale } from '../types/index.ts';

export type TextDirection = 'ltr' | 'rtl';

export interface LocaleMeta {
  code: SupportedLocale;
  label: string;
  nativeLabel: string;
  dir: TextDirection;
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: 'en', label: 'EN', nativeLabel: 'English', dir: 'ltr' },
  { code: 'fr', label: 'FR', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'ar', label: 'AR', nativeLabel: 'العربية', dir: 'rtl' },
];

export const DEFAULT_LOCALE: SupportedLocale = 'en';

export function getLocaleDirection(locale: SupportedLocale): TextDirection {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
