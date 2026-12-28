import fixture from '../../scripts/fixtures/valid/lk/fixture-ok.json';
import {
  buildReplay,
  chooseReply,
  cluesSeen,
  currentReplies,
  enumeratePaths,
  groupByCountry,
  isFullyTranslated,
  localize,
  localizeWithLang,
  scoreResults,
  startGame,
} from './game';
import type { Scam } from './types';

const scam = fixture as Scam;

describe('game engine', () => {
  it('starts at the start step with its messages', () => {
    const s = startGame(scam);
    expect(s.stepId).toBe('s1');
    expect(s.transcript).toEqual([{ from: 'them', stepId: 's1', messageIndex: 0 }]);
    expect(currentReplies(scam, s)).toHaveLength(2);
  });

  it('moves to the next step and records the reply', () => {
    const s = chooseReply(scam, startGame(scam), 1);
    expect(s.stepId).toBe('s2');
    expect(s.ending).toBeUndefined();
    expect(s.transcript.map((e) => e.from)).toEqual(['them', 'me', 'them']);
  });

  it('ends the game and stops offering replies', () => {
    const s = chooseReply(scam, chooseReply(scam, startGame(scam), 1), 1);
    expect(s.ending).toBe('scammed');
    expect(currentReplies(scam, s)).toEqual([]);
    expect(() => chooseReply(scam, s, 0)).toThrow();
  });

  it('does not mutate the previous state', () => {
    const first = startGame(scam);
    chooseReply(scam, first, 1);
    expect(first.transcript).toHaveLength(1);
  });

  it('builds a replay with red flags attached to messages', () => {
    const s = chooseReply(scam, startGame(scam), 0);
    const replay = buildReplay(scam, s);
    expect(replay[0]).toMatchObject({ from: 'them', note: false, clues: [{ id: 'urgent', kind: 'red' }] });
    expect(replay[1]).toMatchObject({ from: 'me' });
    expect(cluesSeen(scam, s).map((c) => c.id)).toEqual(['urgent']);
  });

  it('enumerates every path to an ending', () => {
    expect(enumeratePaths(scam)).toEqual([
      { choices: [0], ending: 'safe' },
      { choices: [1, 0], ending: 'risky' },
      { choices: [1, 1], ending: 'scammed' },
    ]);
  });

  it('localizes with a fallback to English', () => {
    expect(localize({ en: 'Hi', si: 'ආයුබෝවන්' }, 'si')).toBe('ආයුබෝවන්');
    expect(localize({ en: 'Hi' }, 'si')).toBe('Hi');
  });

  it('scores safe endings as good', () => {
    expect(scoreResults({ a: 'safe', b: 'scammed', c: 'overcautious' }, ['a', 'b', 'c', 'd'])).toEqual({
      played: 3,
      good: 1,
      total: 4,
    });
  });
});

describe('English fallback', () => {
  const scam = fixture as Scam;
  const englishOnly = <T,>(value: T): T =>
    JSON.parse(JSON.stringify(value), (key, v) => (key === 'si' ? undefined : v));

  it('says which language a text was shown in', () => {
    expect(localizeWithLang({ en: 'Hi', si: 'ආයුබෝවන්' }, 'si')).toEqual({ text: 'ආයුබෝවන්', lang: 'si' });
    expect(localizeWithLang({ en: 'Hi' }, 'si')).toEqual({ text: 'Hi', lang: 'en' });
    expect(localizeWithLang({ en: 'Hi', si: '' }, 'si')).toEqual({ text: 'Hi', lang: 'en' });
    expect(localizeWithLang({ en: 'Hi' }, 'en')).toEqual({ text: 'Hi', lang: 'en' });
  });

  it('knows whether a whole scenario is translated', () => {
    expect(isFullyTranslated(scam, 'si')).toBe(true);
    expect(isFullyTranslated(scam, 'en')).toBe(true);
    expect(isFullyTranslated(englishOnly(scam), 'si')).toBe(false);
    expect(isFullyTranslated(englishOnly(scam), 'en')).toBe(true);

    // One missing reply translation deep in the steps is enough.
    const partial = structuredClone(scam);
    delete partial.steps[1].replies[0].text.si;
    expect(isFullyTranslated(partial, 'si')).toBe(false);
  });
});

describe('groupByCountry', () => {
  const make = (id: string, country: string) => ({ ...scam, id, country });

  it('puts every scam in one group when there is one country', () => {
    const scams = [make('a', 'lk'), make('b', 'lk')];
    expect(groupByCountry(scams)).toEqual([{ country: 'lk', scams }]);
  });

  it('keeps countries in first-seen order and scams in their order', () => {
    const [a, b, c, d] = [make('a', 'lk'), make('b', 'us'), make('c', 'lk'), make('d', 'us')];
    expect(groupByCountry([a, b, c, d])).toEqual([
      { country: 'lk', scams: [a, c] },
      { country: 'us', scams: [b, d] },
    ]);
  });

  it('returns no groups for no scams', () => {
    expect(groupByCountry([])).toEqual([]);
  });
});
