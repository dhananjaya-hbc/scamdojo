/**
 * Supported languages. To add a language (e.g. Tamil):
 *   1. add an entry here,
 *   2. add src/i18n/strings/<code>.ts,
 *   3. to require it for a country's scam files, add it to that country in
 *      COUNTRY_LOCALES, once every file for that country has the translation.
 * Missing optional translations fall back to DEFAULT_LOCALE at runtime.
 */
export const LOCALES = [
  { code: 'en', englishName: 'English', nativeName: 'English' },
  { code: 'si', englishName: 'Sinhala', nativeName: 'සිංහල' },
] as const;

export type Locale = (typeof LOCALES)[number]['code'];

export const DEFAULT_LOCALE: Locale = 'en';

/**
 * Languages a country's scam files must provide, beyond English. Countries
 * not listed need English only, so anyone can contribute a scenario in English.
 */
const COUNTRY_LOCALES: Readonly<Record<string, readonly Locale[]>> = {
  lk: ['en', 'si'],
};

/** Languages every scam file for `country` must provide; the validator enforces it. */
export function requiredLocales(country: string): readonly Locale[] {
  return Object.hasOwn(COUNTRY_LOCALES, country) ? COUNTRY_LOCALES[country] : [DEFAULT_LOCALE];
}

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((l) => l.code === value);
}
