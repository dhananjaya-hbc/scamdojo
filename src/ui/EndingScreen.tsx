import { useLayoutEffect, useRef } from 'react';
import { isGoodEnding, type GameState } from '../engine/game';
import type { Clue, Scam } from '../engine/types';
import { Tx, useI18n } from './i18n';

interface Props {
  scam: Scam;
  state: GameState;
  onReplay: () => void;
  onRestart: () => void;
  onExit: () => void;
  next?: { href: string; label: string };
}

const ENDING_ICON = { safe: '🛡️', risky: '⚠️', scammed: '💸', overcautious: '🤔' } as const;

export function EndingScreen({ scam, state, onReplay, onRestart, onExit, next }: Props) {
  const { t } = useI18n();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const kind = state.ending!;
  const ending = scam.endings[kind]!;

  useLayoutEffect(() => headingRef.current?.focus(), []);

  const clues: [string, Clue][] = Object.entries(scam.isScam ? scam.redFlags : (scam.safeSigns ?? {}));

  return (
    <section className={`ending ending--${kind}`} aria-labelledby="ending-title">
      <p className="ending__badge">
        <span aria-hidden="true">{ENDING_ICON[kind]} </span>
        {t.ending[kind]}
      </p>
      <h1 id="ending-title" ref={headingRef} tabIndex={-1}>
        <Tx text={ending.title} />
      </h1>
      <p><Tx text={ending.text} /></p>
      <p className={`verdict ${isGoodEnding(kind) ? 'verdict--good' : 'verdict--bad'}`}>
        <strong>{scam.isScam ? t.verdictScam : t.verdictGenuine}</strong>
      </p>

      <div className="actions">
        <button type="button" className="btn btn--primary" onClick={onReplay}>
          {t.seeReplay}
        </button>
        {next && (
          <a className="btn" href={next.href}>
            {next.label}
          </a>
        )}
        <button type="button" className="btn" onClick={onRestart}>
          {t.restart}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onExit}>
          {t.allScenarios}
        </button>
      </div>

      <h2>{scam.isScam ? t.redFlagsHere : t.safeSignsHere}</h2>
      <ul className="clue-list">
        {clues.map(([id, clue]) => (
          <li key={id} className={scam.isScam ? 'clue clue--red' : 'clue clue--safe'}>
            <strong><Tx text={clue.title} /></strong>
            <span><Tx text={clue.explanation} /></span>
          </li>
        ))}
      </ul>

      {scam.isScam && scam.ifItHappened && (
        <>
          <h2>{t.ifItHappened}</h2>
          <ul className="advice">
            {scam.ifItHappened.map((tip, i) => (
              <li key={i}><Tx text={tip} /></li>
            ))}
          </ul>
        </>
      )}

      {!scam.isScam && scam.whySafe && (
        <>
          <h2>{t.whySafe}</h2>
          <ul className="advice">
            {scam.whySafe.map((tip, i) => (
              <li key={i}><Tx text={tip} /></li>
            ))}
          </ul>
        </>
      )}

      {scam.sources.length > 0 && (
        <>
          <h2>{t.sources}</h2>
          <ul className="sources">
            {scam.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.title}
                  <span className="visually-hidden"> {t.opensInNewTab}</span>
                </a>{' '}
                — {s.publisher}
                {s.date && `, ${s.date}`}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
