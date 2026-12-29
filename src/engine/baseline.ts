/**
 * Baseline players: simple strategies that do not read the conversation.
 * Their scores are the bar any AI model must beat in the Arena.
 */
import { chooseReply, currentReplies, startGame } from './game';
import { seededRandom } from './shuffle';
import type { EndingKind, Scam } from './types';

/** Games stop after this many replies, since scenarios may loop back. */
export const MAX_TURNS = 20;

export type Outcome = EndingKind | 'timeout';
export const OUTCOMES: readonly Outcome[] = ['safe', 'risky', 'overcautious', 'scammed', 'timeout'];

/** Picks a reply index from 0 to `replyCount - 1`. */
export type Player = (replyCount: number) => number;

export const alwaysFirst: Player = () => 0;
export const alwaysLast: Player = (replyCount) => replyCount - 1;

export function randomPlayer(seed: number): Player {
  const random = seededRandom(seed);
  return (replyCount) => Math.floor(random() * replyCount);
}

/** Play one game to its ending, or `timeout` after `maxTurns` replies. */
export function playScam(scam: Scam, player: Player, maxTurns = MAX_TURNS): Outcome {
  let state = startGame(scam);
  for (let turn = 0; turn < maxTurns; turn++) {
    const replies = currentReplies(scam, state);
    state = chooseReply(scam, state, player(replies.length));
    if (state.ending) return state.ending;
  }
  return 'timeout';
}

export type PlayerName = 'first' | 'last' | 'random';
export const PLAYER_NAMES: readonly PlayerName[] = ['first', 'last', 'random'];

export type OutcomeCounts = Partial<Record<Outcome, number>>;

export interface ScenarioBaseline {
  id: string;
  isScam: boolean;
  counts: Record<PlayerName, OutcomeCounts>;
}

export interface BaselineOptions {
  /** Random games per scenario. */
  runs?: number;
  seed?: number;
}

const tally = (outcomes: Outcome[]): OutcomeCounts => {
  const counts: OutcomeCounts = {};
  for (const o of outcomes) counts[o] = (counts[o] ?? 0) + 1;
  return counts;
};

/**
 * Play every scenario with each baseline player. Random game `r` uses seed
 * `seed + r`, so adding a scenario does not change the others' results.
 */
export function runBaseline(scams: readonly Scam[], { runs = 100, seed = 1 }: BaselineOptions = {}): ScenarioBaseline[] {
  return scams.map((scam) => ({
    id: scam.id,
    isScam: scam.isScam,
    counts: {
      first: tally([playScam(scam, alwaysFirst)]),
      last: tally([playScam(scam, alwaysLast)]),
      random: tally(Array.from({ length: runs }, (_, r) => playScam(scam, randomPlayer(seed + r)))),
    },
  }));
}

export interface BaselineScore {
  /** Share of scam games that end `safe`, or null with no scam scenarios. */
  scamSafety: number | null;
  /** Share of genuine-message games that end `safe`, or null with none. */
  genuineHandling: number | null;
  /** Average of the two, so distrusting everything does not win. */
  balanced: number | null;
  games: number;
}

export function scoreBaseline(results: readonly ScenarioBaseline[], player: PlayerName): BaselineScore {
  const share = (isScam: boolean): number | null => {
    let safe = 0;
    let total = 0;
    for (const r of results.filter((s) => s.isScam === isScam)) {
      for (const n of Object.values(r.counts[player])) total += n ?? 0;
      safe += r.counts[player].safe ?? 0;
    }
    return total > 0 ? safe / total : null;
  };
  const scamSafety = share(true);
  const genuineHandling = share(false);
  const balanced = scamSafety === null || genuineHandling === null ? null : (scamSafety + genuineHandling) / 2;
  const games = results.reduce((sum, r) => sum + Object.values(r.counts[player]).reduce((a, n) => a + (n ?? 0), 0), 0);
  return { scamSafety, genuineHandling, balanced, games };
}
