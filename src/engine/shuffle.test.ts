import fixture from '../../scripts/fixtures/valid/lk/fixture-ok.json';
import { chooseReply, currentReplies, startGame } from './game';
import { replyOrder } from './shuffle';
import type { Scam } from './types';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);

describe('replyOrder', () => {
  it('returns a full permutation of the reply indexes', () => {
    for (let count = 0; count <= 5; count++) {
      for (const seed of SEEDS) {
        const order = replyOrder(count, seed, 'step');
        expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: count }, (_, i) => i));
      }
    }
  });

  it('gives the same order for the same seed and step', () => {
    for (const seed of SEEDS) {
      expect(replyOrder(3, seed, 'step')).toEqual(replyOrder(3, seed, 'step'));
    }
  });

  it('varies the order between seeds, reaching every arrangement', () => {
    const threes = new Set(SEEDS.map((seed) => replyOrder(3, seed, 'step').join()));
    expect(threes.size).toBe(6);
    const twos = new Set(SEEDS.map((seed) => replyOrder(2, seed, 'step').join()));
    expect(twos.size).toBe(2);
  });

  it('shuffles each step separately within one playthrough', () => {
    const differs = SEEDS.some((seed) => replyOrder(3, seed, 'a').join() !== replyOrder(3, seed, 'b').join());
    expect(differs).toBe(true);
  });

  it('accepts any number as a seed', () => {
    for (const seed of [0, -1, 2 ** 32, 2 ** 40 + 3, 0.5]) {
      expect([...replyOrder(3, seed, 'step')].sort()).toEqual([0, 1, 2]);
    }
  });
});

describe('a player who always picks the first reply shown', () => {
  it('no longer reaches the same ending every time', () => {
    const scam = fixture as Scam;
    const endings = new Set(
      SEEDS.map((seed) => {
        let state = startGame(scam);
        while (!state.ending) {
          const order = replyOrder(currentReplies(scam, state).length, seed, state.stepId);
          state = chooseReply(scam, state, order[0]);
        }
        return state.ending;
      }),
    );
    expect(endings.size).toBeGreaterThan(1);
  });
});
