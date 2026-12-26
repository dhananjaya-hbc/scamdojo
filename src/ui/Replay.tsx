import { useLayoutEffect, useRef } from 'react';
import { buildReplay, type GameState } from '../engine/game';
import type { Scam } from '../engine/types';
import { Tx, useI18n } from './i18n';

interface Props {
  scam: Scam;
  state: GameState;
  onBack: () => void;
  onRestart: () => void;
}

export function Replay({ scam, state, onBack, onRestart }: Props) {
  const { t } = useI18n();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const entries = buildReplay(scam, state);
  const isCall = scam.channel === 'call';

  useLayoutEffect(() => headingRef.current?.focus(), []);

  return (
    <section className="replay" aria-labelledby="replay-title">
      <h1 id="replay-title" ref={headingRef} tabIndex={-1}>
        {t.replayTitle}
      </h1>
      <p>{t.replayIntro}</p>

      <ol className="replay__list">
        {entries.map((entry, i) => {
          if (entry.from === 'me') {
            return (
              <li key={i} className="replay__item replay__item--me">
                <div className="bubble bubble--me">
                  <span className="visually-hidden">{t.yourChoice}: </span>
                  <Tx text={entry.text} />
                </div>
                {entry.feedback && <p className="replay__feedback"><Tx text={entry.feedback} /></p>}
              </li>
            );
          }
          const marked = entry.clues.length > 0;
          const hasRed = entry.clues.some((c) => c.kind === 'red');
          return (
            <li key={i} className="replay__item">
              <div
                className={`bubble ${entry.note ? 'bubble--note' : 'bubble--them'}${marked ? (hasRed ? ' bubble--flagged' : ' bubble--safe') : ''}`}
              >
                {isCall && !entry.note && <span className="bubble__speaker">{t.caller}: </span>}
                <Tx text={entry.text} />
              </div>
              {entry.clues.map((clue) => (
                <div key={clue.id} className={`clue clue--${clue.kind}`}>
                  <strong>
                    <span aria-hidden="true">{clue.kind === 'red' ? '🚩 ' : '✅ '}</span>
                    {clue.kind === 'red' ? t.redFlag : t.safeSign}: <Tx text={clue.title} />
                  </strong>
                  <span><Tx text={clue.explanation} /></span>
                </div>
              ))}
            </li>
          );
        })}
      </ol>

      <div className="actions">
        <button type="button" className="btn btn--primary" onClick={onBack}>
          {t.backToResult}
        </button>
        <button type="button" className="btn" onClick={onRestart}>
          {t.restart}
        </button>
      </div>
    </section>
  );
}
