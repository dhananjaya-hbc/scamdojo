import type { Locale } from '../locales';
import { en, type UiStrings } from './en';
import { si } from './si';

export type { UiStrings };

export const STRINGS: Record<Locale, UiStrings> = { en, si };

/** Replace {name} placeholders. */
export function format(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => vars[key] ?? m);
}
