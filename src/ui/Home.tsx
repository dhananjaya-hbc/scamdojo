import { isFullyTranslated, scoreResults, type Results } from '../engine/game';
import type { Scam } from '../engine/types';
import { format } from '../i18n/strings';
import { Tx, useI18n } from './i18n';
import { routeHref } from './useHashRoute';

const CHANNEL_ICON: Record<Scam['channel'], string> = { sms: '✉️', chat: '💬', call: '📞' };

export function Home({ scams, results }: { scams: Scam[]; results: Results }) {
  const { locale, t } = useI18n();
  const score = scoreResults(results, scams.map((s) => s.id));
  const next = scams.find((s) => !results[s.id]);

  return (
    <div className="home">
      <section className="hero" aria-labelledby="home-title">
        <h1 id="home-title">{t.tagline}</h1>
        <p>{t.homeIntro}</p>
        <div className="actions">
          {next && (
            <a className="btn btn--primary" href={routeHref({ name: 'play', id: next.id })}>
              {score.played === 0 ? t.startPlaying : t.continuePlaying}
            </a>
          )}
          {score.played > 0 && (
            <a className="btn" href={routeHref({ name: 'score' })}>
              {t.seeScore}
            </a>
          )}
        </div>
        {score.played > 0 && (
          <p className="hero__progress">
            {format(t.progress, { played: String(score.played), total: String(score.total) })}
          </p>
        )}
      </section>

      <section aria-labelledby="scenarios-title">
        <h2 id="scenarios-title">{t.scenarios}</h2>
        <ul className="cards">
          {scams.map((scam) => (
            <li key={scam.id}>
              <a className="card" href={routeHref({ name: 'play', id: scam.id })}>
                <span className="card__channel">
                  <span aria-hidden="true">{CHANNEL_ICON[scam.channel]} </span>
                  {t.channel[scam.channel]}
                </span>
                <strong className="card__title"><Tx text={scam.title} /></strong>
                <span className="card__summary"><Tx text={scam.summary} /></span>
                {!isFullyTranslated(scam, locale) && <span className="card__lang">{t.englishOnly}</span>}
                {results[scam.id] && (
                  <span className={`card__result card__result--${results[scam.id]}`}>{t.ending[results[scam.id]]}</span>
                )}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <footer className="site-footer">
        <p>{t.privacy}</p>
        <p>{t.licence}</p>
      </footer>
    </div>
  );
}
