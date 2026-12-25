import type { Locale } from '../i18n/locales';

/** Text in several languages. `en` is always required; others per requiredLocales(country). */
export type LocalizedText = { en: string } & Partial<Record<Locale, string>>;

export type Channel = 'sms' | 'chat' | 'call';
export const CHANNELS: readonly Channel[] = ['sms', 'chat', 'call'];

/**
 * How a playthrough ended.
 * - safe: the player spotted the scam and escaped (or handled a genuine message well)
 * - risky: the player gave something away or nearly did, but stopped
 * - scammed: the player lost money or access
 * - overcautious: genuine messages only — the player rejected something real
 */
export type EndingKind = 'safe' | 'risky' | 'scammed' | 'overcautious';
export const ENDING_KINDS: readonly EndingKind[] = ['safe', 'risky', 'scammed', 'overcautious'];

export interface Source {
  url: string;
  title: string;
  publisher: string;
  /** ISO date (YYYY-MM-DD) the source was published, if known. */
  date?: string;
}

/** A warning sign (scams) or reassuring sign (genuine messages). */
export interface Clue {
  title: LocalizedText;
  explanation: LocalizedText;
}

export interface Message {
  text: LocalizedText;
  /**
   * true for something the player sees that is not said by the sender,
   * e.g. a web page or an SMS that arrives during a call.
   */
  note?: boolean;
  /** Ids from `redFlags` or `safeSigns` that this message shows. */
  clues?: string[];
}

export interface Reply {
  text: LocalizedText;
  /** Id of the next step. Exactly one of `next` or `ending` is set. */
  next?: string;
  /** Ending reached by choosing this reply. */
  ending?: EndingKind;
  /** Short feedback shown in the replay for this choice. */
  feedback?: LocalizedText;
}

export interface Step {
  id: string;
  /** Messages from the other side, shown in order before the replies. */
  messages: Message[];
  /** 2-3 preset replies. */
  replies: Reply[];
}

export interface Ending {
  title: LocalizedText;
  text: LocalizedText;
}

export interface Scam {
  id: string;
  /** ISO 3166-1 alpha-2, lower case; matches the folder name. */
  country: string;
  category: string;
  channel: Channel;
  /** false for genuine messages included so that distrusting everything is not always right. */
  isScam: boolean;
  sources: Source[];
  title: LocalizedText;
  summary: LocalizedText;
  /** Display name of the other side (invented). */
  sender: LocalizedText;
  /** Optional situation shown before the chat, e.g. "You ordered shoes online last week." */
  context?: LocalizedText;
  start: string;
  steps: Step[];
  redFlags: Record<string, Clue>;
  safeSigns?: Record<string, Clue>;
  endings: Partial<Record<EndingKind, Ending>>;
  /** What to do if this happened to you (scams). */
  ifItHappened?: LocalizedText[];
  /** Why this message is safe (genuine messages). */
  whySafe?: LocalizedText[];
}
