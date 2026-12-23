import type { Results } from '../engine/game';
import type { Scam } from '../engine/types';
import { useI18n } from './i18n';
import { routeHref } from './useHashRoute';

export function Home({ scams, results }: { scams: Scam[]; results: Results }) {
  const { t, tx } = useI18n();
  return (
    <section className="home" aria-labelledby="home-title">
      <h1 id="home-title">{t.tagline}</h1>
      <ul className="cards">
        {scams.map((scam) => (
          <li key={scam.id}>
            <a className="card" href={routeHref({ name: 'play', id: scam.id })}>
              <span className="card__channel">{t.channel[scam.channel]}</span>
              <strong className="card__title">{tx(scam.title)}</strong>
              <span className="card__summary">{tx(scam.summary)}</span>
              {results[scam.id] && <span className="card__result">{t.ending[results[scam.id]]}</span>}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
