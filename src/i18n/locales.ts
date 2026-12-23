/**
 * Supported languages. To add a language (e.g. Tamil):
 *   1. add an entry here,
 *   2. add src/i18n/strings/<code>.ts,
 *   3. add it to REQUIRED_LOCALES once every scam file has the translation.
 * Missing optional translations fall back to DEFAULT_LOCALE at runtime.
 */
export const LOCALES = [
  { code: 'en', englishName: 'English', nativeName: 'English' },
  { code: 'si', englishName: 'Sinhala', nativeName: 'සිංහල' },
] as const;

export type Locale = (typeof LOCALES)[number]['code'];

export const DEFAULT_LOCALE: Locale = 'en';

/** Every scam file must provide these languages; the validator enforces it. */
export const REQUIRED_LOCALES: readonly Locale[] = ['en', 'si'];

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((l) => l.code === value);
}
