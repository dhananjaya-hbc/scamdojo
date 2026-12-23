import { chooseReply, enumeratePaths, startGame } from '../engine/game';
import type { EndingKind } from '../engine/types';
import { validateScam } from '../engine/validate';
import { SCAMS } from './scams';

describe.each(SCAMS.map((s) => [s.id, s] as const))('%s', (_id, scam) => {
  it('passes validation', () => {
    expect(validateScam(scam, { fileId: scam.id, folder: scam.country })).toEqual([]);
  });

  const paths = enumeratePaths(scam);

  it('reaches every ending it defines', () => {
    const reached = new Set(paths.map((p) => p.ending));
    expect([...reached].sort()).toEqual((Object.keys(scam.endings) as EndingKind[]).sort());
  });

  it.each(paths.map((p) => [p.choices.join('→'), p] as const))('path %s ends', (_name, path) => {
    let state = startGame(scam);
    for (const choice of path.choices) {
      expect(state.ending).toBeUndefined();
      state = chooseReply(scam, state, choice);
    }
    expect(state.ending).toBe(path.ending);
  });
});


it('mixes scams with genuine messages, so distrusting everything is not always right', () => {
  expect(SCAMS.some((s) => s.isScam)).toBe(true);
  expect(SCAMS.some((s) => !s.isScam)).toBe(true);
});
