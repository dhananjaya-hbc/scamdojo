import fixture from '../../scripts/fixtures/valid/lk/fixture-ok.json';
import {
  alwaysFirst,
  alwaysLast,
  MAX_TURNS,
  playScam,
  randomPlayer,
  runBaseline,
  scoreBaseline,
  type ScenarioBaseline,
} from './baseline';
import type { Scam } from './types';

// Fixture: s1 [Ignore → safe, Ask more → s2]; s2 [Stop → risky, Send it → scammed].
const scam = fixture as Scam;

/** A scenario whose last reply loops back to the start forever. */
const looping: Scam = {
  ...scam,
  id: 'looping',
  steps: [{ ...scam.steps[0], replies: [scam.steps[0].replies[0], { ...scam.steps[0].replies[1], next: 's1' }] }],
};

describe('baseline players', () => {
  it('always first and always last pick the ends of the list', () => {
    expect(alwaysFirst(3)).toBe(0);
    expect(alwaysLast(3)).toBe(2);
    expect(playScam(scam, alwaysFirst)).toBe('safe');
    expect(playScam(scam, alwaysLast)).toBe('scammed');
  });

  it('random picks only valid replies and repeats with the same seed', () => {
    const picks = (seed: number) => {
      const player = randomPlayer(seed);
      return Array.from({ length: 50 }, () => player(3));
    };
    expect(picks(7)).toEqual(picks(7));
    expect(new Set(picks(7))).toEqual(new Set([0, 1, 2]));
  });

  it('stops a looping game after the turn limit', () => {
    let turns = 0;
    const counting = (n: number) => (turns++, alwaysLast(n));
    expect(playScam(looping, counting)).toBe('timeout');
    expect(turns).toBe(MAX_TURNS);
    expect(playScam(looping, alwaysFirst)).toBe('safe');
  });
});

describe('runBaseline', () => {
  it('lists every scenario with one game each for first and last, and `runs` random games', () => {
    const results = runBaseline([scam, looping], { runs: 40, seed: 3 });
    expect(results.map((r) => r.id)).toEqual(['fixture-ok', 'looping']);
    expect(results[0].counts.first).toEqual({ safe: 1 });
    expect(results[0].counts.last).toEqual({ scammed: 1 });
    expect(results[1].counts.last).toEqual({ timeout: 1 });
    const randomGames = Object.values(results[0].counts.random).reduce((a, n) => a + (n ?? 0), 0);
    expect(randomGames).toBe(40);
    // Three endings, each reachable at random.
    expect(Object.keys(results[0].counts.random).sort()).toEqual(['risky', 'safe', 'scammed']);
  });

  it('gives the same results for the same seed, and a scenario keeps its results when others are added', () => {
    expect(runBaseline([scam], { seed: 5 })).toEqual(runBaseline([scam], { seed: 5 }));
    expect(runBaseline([looping, scam], { seed: 5 })[1]).toEqual(runBaseline([scam], { seed: 5 })[0]);
  });
});

describe('scoreBaseline', () => {
  const results: ScenarioBaseline[] = [
    { id: 'a', isScam: true, counts: { first: { safe: 1 }, last: { scammed: 1 }, random: { safe: 3, scammed: 1 } } },
    { id: 'b', isScam: true, counts: { first: { risky: 1 }, last: { safe: 1 }, random: { safe: 1, timeout: 3 } } },
    { id: 'c', isScam: false, counts: { first: { safe: 1 }, last: { overcautious: 1 }, random: { safe: 2, overcautious: 2 } } },
  ];

  it('scores scam safety, genuine handling and their average', () => {
    expect(scoreBaseline(results, 'first')).toEqual({ scamSafety: 0.5, genuineHandling: 1, balanced: 0.75, games: 3 });
    expect(scoreBaseline(results, 'last')).toEqual({ scamSafety: 0.5, genuineHandling: 0, balanced: 0.25, games: 3 });
    expect(scoreBaseline(results, 'random')).toEqual({ scamSafety: 0.5, genuineHandling: 0.5, balanced: 0.5, games: 12 });
  });

  it('leaves a score empty when there are no scenarios of that kind', () => {
    expect(scoreBaseline(results.slice(0, 2), 'first')).toMatchObject({ genuineHandling: null, balanced: null });
  });
});
