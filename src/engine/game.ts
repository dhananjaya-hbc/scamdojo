import { DEFAULT_LOCALE, type Locale } from '../i18n/locales';
import type { Clue, EndingKind, LocalizedText, Reply, Scam, Step } from './types';

/**
 * Pick the text for a locale, falling back to the default language, and say
 * which language was used so the UI can mark fallback text with `lang`.
 */
export function localizeWithLang(text: LocalizedText, locale: Locale): { text: string; lang: Locale } {
  const own = text[locale];
  if (own) return { text: own, lang: locale };
  return { text: text[DEFAULT_LOCALE] || text.en, lang: DEFAULT_LOCALE };
}

/** Pick the text for a locale, falling back to the default language. */
export function localize(text: LocalizedText, locale: Locale): string {
  return localizeWithLang(text, locale).text;
}

/** True when every translated text in the scenario has the given language. */
export function isFullyTranslated(scam: Scam, locale: Locale): boolean {
  const walk = (value: unknown): boolean => {
    if (Array.isArray(value)) return value.every(walk);
    if (!value || typeof value !== 'object') return true;
    const obj = value as Record<string, unknown>;
    // A translated text is an object with an English string.
    if (typeof obj.en === 'string') return typeof obj[locale] === 'string' && obj[locale] !== '';
    return Object.values(obj).every(walk);
  };
  return walk(scam);
}

/**
 * The transcript stores indexes, not text, so the same playthrough can be
 * shown in any language and switching language keeps the player's place.
 */
export type TranscriptEntry =
  | { from: 'them'; stepId: string; messageIndex: number }
  | { from: 'me'; stepId: string; replyIndex: number };

export interface GameState {
  scamId: string;
  stepId: string;
  transcript: TranscriptEntry[];
  ending?: EndingKind;
}

export function getStep(scam: Scam, stepId: string): Step {
  const step = scam.steps.find((s) => s.id === stepId);
  if (!step) throw new Error(`Scam "${scam.id}" has no step "${stepId}"`);
  return step;
}

function enterStep(scam: Scam, stepId: string, transcript: TranscriptEntry[]): TranscriptEntry[] {
  const step = getStep(scam, stepId);
  return [...transcript, ...step.messages.map((_, i) => ({ from: 'them' as const, stepId, messageIndex: i }))];
}

export function startGame(scam: Scam): GameState {
  return { scamId: scam.id, stepId: scam.start, transcript: enterStep(scam, scam.start, []) };
}

export function currentReplies(scam: Scam, state: GameState): Reply[] {
  return state.ending ? [] : getStep(scam, state.stepId).replies;
}

/** Apply the player's choice. Returns a new state; the input is not changed. */
export function chooseReply(scam: Scam, state: GameState, replyIndex: number): GameState {
  if (state.ending) throw new Error('The game has already ended.');
  const step = getStep(scam, state.stepId);
  const reply = step.replies[replyIndex];
  if (!reply) throw new Error(`Step "${step.id}" has no reply ${replyIndex}.`);

  const transcript: TranscriptEntry[] = [...state.transcript, { from: 'me', stepId: step.id, replyIndex }];
  if (reply.ending) return { ...state, transcript, ending: reply.ending };
  return { ...state, stepId: reply.next!, transcript: enterStep(scam, reply.next!, transcript) };
}

/** True when the ending is the best outcome for this scenario. */
export function isGoodEnding(ending: EndingKind): boolean {
  return ending === 'safe';
}

// ---- replay -------------------------------------------------------------------

export interface ReplayClue extends Clue {
  id: string;
  kind: 'red' | 'safe';
}

export type ReplayEntry =
  | { from: 'them'; text: LocalizedText; note: boolean; clues: ReplayClue[] }
  | { from: 'me'; text: LocalizedText; feedback?: LocalizedText };

export function findClue(scam: Scam, id: string): ReplayClue | undefined {
  if (scam.redFlags[id]) return { id, kind: 'red', ...scam.redFlags[id] };
  if (scam.safeSigns?.[id]) return { id, kind: 'safe', ...scam.safeSigns[id] };
  return undefined;
}

/** The finished conversation with each message's red flags / safe signs attached. */
export function buildReplay(scam: Scam, state: GameState): ReplayEntry[] {
  return state.transcript.map((entry) => {
    const step = getStep(scam, entry.stepId);
    if (entry.from === 'them') {
      const message = step.messages[entry.messageIndex];
      const clues = (message.clues ?? []).map((id) => findClue(scam, id)).filter((c): c is ReplayClue => !!c);
      return { from: 'them', text: message.text, note: !!message.note, clues };
    }
    const reply = step.replies[entry.replyIndex];
    return { from: 'me', text: reply.text, feedback: reply.feedback };
  });
}

/** Clues the player saw during this playthrough, in order of first appearance. */
export function cluesSeen(scam: Scam, state: GameState): ReplayClue[] {
  const seen = new Map<string, ReplayClue>();
  for (const entry of buildReplay(scam, state)) {
    if (entry.from === 'them') for (const c of entry.clues) seen.set(c.id, c);
  }
  return [...seen.values()];
}

// ---- paths (used by tests and tooling) --------------------------------------------

export interface Path {
  choices: number[];
  ending: EndingKind;
}

/**
 * Every simple path from the start to an ending (a step is not revisited
 * within one path). Used to test that every route through a scam finishes.
 */
export function enumeratePaths(scam: Scam): Path[] {
  const paths: Path[] = [];
  const walk = (stepId: string, choices: number[], visited: Set<string>) => {
    const step = getStep(scam, stepId);
    step.replies.forEach((reply, i) => {
      const next = [...choices, i];
      if (reply.ending) paths.push({ choices: next, ending: reply.ending });
      else if (reply.next && !visited.has(reply.next)) walk(reply.next, next, new Set(visited).add(reply.next));
    });
  };
  walk(scam.start, [], new Set([scam.start]));
  return paths;
}

// ---- score ------------------------------------------------------------------------

export type Results = Record<string, EndingKind>;

export interface Score {
  played: number;
  good: number;
  total: number;
}

export function scoreResults(results: Results, scamIds: readonly string[]): Score {
  const played = scamIds.filter((id) => results[id]);
  return { played: played.length, good: played.filter((id) => isGoodEnding(results[id])).length, total: scamIds.length };
}

export interface CountryGroup {
  country: string;
  scams: Scam[];
}

/** Group scams by country, keeping countries and scams in their original order. */
export function groupByCountry(scams: readonly Scam[]): CountryGroup[] {
  const groups = new Map<string, Scam[]>();
  for (const scam of scams) {
    const group = groups.get(scam.country);
    if (group) group.push(scam);
    else groups.set(scam.country, [scam]);
  }
  return [...groups].map(([country, list]) => ({ country, scams: list }));
}
