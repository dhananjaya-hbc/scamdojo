import type { Scam } from '../engine/types';
import { Game } from './Game';
import { Home } from './Home';
import { Score } from './Score';
import { useI18n } from './i18n';
import { LanguageSwitch } from './LanguageSwitch';
import { routeHref, useHashRoute } from './useHashRoute';
import { useResults } from './useResults';

export function App({ scams }: { scams: Scam[] }) {
  const { t } = useI18n();
  const [route, go] = useHashRoute();
  const { results, record, reset } = useResults();

  let page;
  if (route.name === 'play') {
    const scam = scams.find((s) => s.id === route.id);
    // After an ending: the next scenario not yet played, or the score page.
    const next = scams.find((s) => s.id !== route.id && !results[s.id]);
    page = scam ? (
      <Game
        key={scam.id}
        scam={scam}
        onFinish={(e) => record(scam.id, e)}
        onExit={() => go({ name: 'home' })}
        next={
          next
            ? { href: routeHref({ name: 'play', id: next.id }), label: t.nextScenario }
            : { href: routeHref({ name: 'score' }), label: t.seeScore }
        }
      />
    ) : (
      <p role="alert">{t.notFound}</p>
    );
  } else if (route.name === 'score') {
    page = <Score scams={scams} results={results} onReset={reset} />;
  } else {
    page = <Home scams={scams} results={results} />;
  }

  return (
    <>
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <header className="site-header">
        <a className="site-header__brand" href={routeHref({ name: 'home' })}>
          <span aria-hidden="true">🥋 </span>
          {t.appName}
        </a>
        <LanguageSwitch />
      </header>
      <main id="main" tabIndex={-1}>
        {page}
      </main>
    </>
  );
}
