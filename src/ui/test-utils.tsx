import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { Locale } from '../i18n/locales';
import { I18nProvider } from './i18n';

/** Make prefers-reduced-motion return `reduce` so messages appear without typing delays. */
export function mockReducedMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

export function renderWithI18n(ui: ReactElement, locale: Locale = 'en') {
  return render(<I18nProvider initial={locale}>{ui}</I18nProvider>);
}
