import { useEffect, useRef } from 'react';
import { scoreResults, type Results } from '../engine/game';
import type { Scam } from '../engine/types';
import { format } from '../i18n/strings';
import { useI18n } from './i18n';
import { ShareButton } from './ShareButton';
import { routeHref } from './useHashRoute';

interface Props {
  scams: Scam[];
  results: Results;
  onReset: () => void;
}

export function Score({ scams, results, onReset }: Props) {
  const { t, tx } = useI18n();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const score = scoreResults(results, scams.map((s) => s.id));

  useEffect(() => headingRef.current?.focus(), []);

  const message =
    score.played === 0
      ? t.scoreEmpty
      : score.good === score.played
        ? t.scoreAll
        : score.good > 0
          ? t.scoreSome
          : t.scoreNone;

  return (
    <section className="score" aria-labelledby="score-title">
      <h1 id="score-title" ref={headingRef} tabIndex={-1}>
        {t.scoreTitle}
      </h1>
      {score.played > 0 && (
        <p className="score__big">
          {format(t.scoreLine, { good: String(score.good), played: String(score.played) })}
        </p>
      )}
      <p>{message}</p>

      <ul className="score__list">
        {scams.map((scam) => {
          const ending = results[scam.id];
          return (
            <li key={scam.id}>
              <a href={routeHref({ name: 'play', id: scam.id })}>{tx(scam.title)}</a>
              <span className={`score__result score__result--${ending ?? 'none'}`}>
                {ending ? t.ending[ending] : t.scoreUnplayed}
              </span>
            </li>
          );
        })}
      </ul>

      <ShareButton />

      {score.played > 0 && (
        <div className="actions">
          <button type="button" className="btn btn--ghost" onClick={onReset}>
            {t.playAgain}
          </button>
        </div>
      )}
    </section>
  );
}
