import { LOCALES } from '../i18n/locales';
import { useI18n } from './i18n';

export function LanguageSwitch() {
  const { locale, setLocale, t } = useI18n();
  return (
    <div className="lang-switch" role="group" aria-label={t.language}>
      {LOCALES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={locale === l.code}
          onClick={() => setLocale(l.code)}
        >
          {l.nativeName}
        </button>
      ))}
    </div>
  );
}
