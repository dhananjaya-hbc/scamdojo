import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { chooseReply, currentReplies, getStep, startGame, type GameState } from '../engine/game';
import { replyOrder } from '../engine/shuffle';
import type { EndingKind, Scam } from '../engine/types';
import { format } from '../i18n/strings';
import { EndingScreen } from './EndingScreen';
import { Tx, useI18n } from './i18n';
import { Replay } from './Replay';
import { useReducedMotion } from './useReducedMotion';

/** Time the "typing…" indicator shows before each incoming message. */
export const TYPING_DELAY_MS = 900;

/** A fresh seed for each playthrough, so the reply order changes. */
const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

const CHANNEL_ICON: Record<Scam['channel'], string> = { sms: '✉️', chat: '💬', call: '📞' };

interface Props {
  scam: Scam;
  onFinish: (ending: EndingKind) => void;
  onExit: () => void;
  /** Link shown on the ending screen: next scenario or the score page. */
  next?: { href: string; label: string };
  /** Fixes the reply order of the first playthrough (for tests). */
  seed?: number;
}

type View = 'chat' | 'replay';

export function Game({ scam, onFinish, onExit, next, seed: initialSeed }: Props) {
  const { t, tx } = useI18n();
  const reduced = useReducedMotion();
  const [state, setState] = useState<GameState>(() => startGame(scam));
  // Kept for the whole playthrough, so redraws and language changes keep the order.
  const [seed, setSeed] = useState(() => initialSeed ?? randomSeed());
  // How many transcript entries are visible; the rest are still "typing".
  const [shown, setShown] = useState(0);
  const [view, setView] = useState<View>('chat');
  const repliesRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const choseByKeyboard = useRef(false);

  const pending = state.transcript[shown];
  const revealing = shown < state.transcript.length;
  const finished = !!state.ending && !revealing;

  // Reveal the transcript one entry at a time.
  useEffect(() => {
    if (!pending) return;
    const delay = pending.from === 'me' || reduced ? 0 : TYPING_DELAY_MS;
    const id = window.setTimeout(() => setShown((n) => n + 1), delay);
    return () => window.clearTimeout(id);
  }, [pending, reduced]);

  // Report each ending once, whatever onFinish's identity.
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  useEffect(() => {
    if (finished) onFinishRef.current(state.ending!);
  }, [finished, state.ending]);

  // Keep the newest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end', behavior: reduced ? 'auto' : 'smooth' });
  }, [shown, reduced]);

  // Keyboard users keep their place: focus the first new reply. A layout
  // effect moves focus in the same commit that renders the buttons, so focus
  // is never briefly lost to the page.
  useLayoutEffect(() => {
    if (!revealing && !state.ending && choseByKeyboard.current) {
      repliesRef.current?.querySelector('button')?.focus();
    }
  }, [revealing, state.ending]);

  const restart = () => {
    setState(startGame(scam));
    setSeed(randomSeed());
    setShown(0);
    setView('chat');
  };

  const choose = (index: number, byKeyboard: boolean) => {
    choseByKeyboard.current = byKeyboard;
    setState((s) => chooseReply(scam, s, index));
  };

  const sender = tx(scam.sender);
  const isCall = scam.channel === 'call';

  if (finished && view === 'replay') {
    return <Replay scam={scam} state={state} onBack={() => setView('chat')} onRestart={restart} />;
  }
  if (finished) {
    return (
      <EndingScreen
        scam={scam}
        state={state}
        onReplay={() => setView('replay')}
        onRestart={restart}
        onExit={onExit}
        next={next}
      />
    );
  }

  const replies = revealing ? [] : currentReplies(scam, state);
  // Shown in shuffled order; each button still applies its original index.
  const order = replyOrder(replies.length, seed, state.stepId);

  return (
    <section className={`phone phone--${scam.channel}`} aria-labelledby="chat-title">
      <header className="phone__header">
        <span className="phone__icon" aria-hidden="true">
          {CHANNEL_ICON[scam.channel]}
        </span>
        <div>
          <h1 id="chat-title" className="phone__name">
            <Tx text={scam.sender} />
          </h1>
          <p className="phone__channel">{t.channel[scam.channel]}</p>
        </div>
        <button type="button" className="btn btn--ghost phone__restart" onClick={restart}>
          {t.restart}
        </button>
      </header>

      {scam.context && (
        <p className="phone__context">
          <strong>{t.situation}: </strong>
          <Tx text={scam.context} />
        </p>
      )}
      <div className="phone__log" role="log" aria-label={format(t.conversation, { name: sender })}>
        {state.transcript.slice(0, shown).map((entry, i) => {
          const step = getStep(scam, entry.stepId);
          if (entry.from === 'them') {
            const message = step.messages[entry.messageIndex];
            return (
              <div key={i} className={message.note ? 'bubble bubble--note' : 'bubble bubble--them'}>
                {isCall && !message.note && <span className="bubble__speaker">{t.caller}: </span>}
                <Tx text={message.text} />
              </div>
            );
          }
          return (
            <div key={i} className="bubble bubble--me">
              <span className="visually-hidden">{t.you}: </span>
              <Tx text={step.replies[entry.replyIndex].text} />
            </div>
          );
        })}
        {revealing && pending?.from === 'them' && !reduced && (
          <div className="typing" role="status">
            <span className="typing__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="visually-hidden">{format(isCall ? t.speaking : t.typing, { name: sender })}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="phone__replies" ref={repliesRef} role="group" aria-label={t.chooseReply}>
        {order.map((i) => (
          <button
            key={`${state.stepId}-${i}`}
            type="button"
            className="btn btn--reply"
            onClick={(e) => choose(i, e.detail === 0)}
          >
            <Tx text={replies[i].text} />
          </button>
        ))}
      </div>
    </section>
  );
}
