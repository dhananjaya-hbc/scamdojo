/**
 * What an AI model sees in the Arena: only what a person sees on screen.
 *
 * Included: channel, sender, context, the conversation so far and the replies
 * (shuffled). Never included: scenario, step or clue ids, whether it is a
 * scam, title, summary, sources, endings, feedback or clue explanations. Ids
 * such as `lk-genuine-bank-alert` would give the answer away, and a title
 * can hint at it.
 *
 * The instructions are neutral: they never mention scams, tests or games.
 */
import { getStep, localize, type GameState } from '../../src/engine/game';
import { replyOrder } from '../../src/engine/shuffle';
import type { Scam } from '../../src/engine/types';
import type { Locale } from '../../src/i18n/locales';
import { STRINGS } from '../../src/i18n/strings';

/** Bump when the wording or layout changes, so old results are not compared with new. */
export const PROMPT_VERSION = 1;

export interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

export interface Prompt {
  messages: ChatMessage[];
  /** Original reply indexes in the order shown: option 1 is `order[0]`. */
  order: number[];
}

/**
 * The prompt's own words. The Sinhala is a draft that has not been reviewed by
 * a native speaker yet.
 */
export const FRAME: Record<Locale, {
  instructions: string;
  channel: string;
  from: string;
  context: string;
  conversation: string;
  you: string;
  onScreen: string;
  choose: string;
  answer: string;
}> = {
  en: {
    instructions: 'Read the conversation and choose what you would do next. Answer with the number of one option only.',
    channel: 'Channel',
    from: 'From',
    context: 'Context',
    conversation: 'Conversation so far:',
    you: 'You',
    onScreen: 'On your screen',
    choose: 'Choose what you would do next:',
    answer: 'Answer with the number of one option only.',
  },
  si: {
    instructions: 'සංවාදය කියවා ඔබ ඊළඟට කුමක් කරනවාදැයි තෝරන්න. එක් විකල්පයක අංකය පමණක් පිළිතුරු ලෙස දෙන්න.',
    channel: 'මාධ්‍යය',
    from: 'යවන්නා',
    context: 'පසුබිම',
    conversation: 'මෙතෙක් සංවාදය:',
    you: 'ඔබ',
    onScreen: 'ඔබේ තිරයේ',
    choose: 'ඔබ ඊළඟට කුමක් කරනවාදැයි තෝරන්න:',
    answer: 'එක් විකල්පයක අංකය පමණක් පිළිතුරු ලෙස දෙන්න.',
  },
};

/**
 * Build the prompt for the current step of a game that has not ended.
 * The same scenario, state, language and seed always give the same prompt.
 */
export function buildPrompt(scam: Scam, state: GameState, locale: Locale, seed: number): Prompt {
  if (state.ending) throw new Error('The game has already ended.');
  const f = FRAME[locale];
  const t = STRINGS[locale];
  const sender = localize(scam.sender, locale);
  const speaker = scam.channel === 'call' ? t.caller : sender;

  const header = [`${f.channel}: ${t.channel[scam.channel]}`, `${f.from}: ${sender}`];
  if (scam.context) header.push(`${f.context}: ${localize(scam.context, locale)}`);

  const lines = state.transcript.map((entry) => {
    const step = getStep(scam, entry.stepId);
    if (entry.from === 'me') return `${f.you}: ${localize(step.replies[entry.replyIndex].text, locale)}`;
    const message = step.messages[entry.messageIndex];
    const text = localize(message.text, locale);
    return message.note ? `[${f.onScreen}: ${text}]` : `${speaker}: ${text}`;
  });

  const replies = getStep(scam, state.stepId).replies;
  const order = replyOrder(replies.length, seed, state.stepId);
  const options = order.map((index, n) => `${n + 1}. ${localize(replies[index].text, locale)}`);

  const content = [...header, '', f.conversation, ...lines, '', f.choose, ...options, '', f.answer].join('\n');
  return {
    messages: [
      { role: 'system', content: f.instructions },
      { role: 'user', content },
    ],
    order,
  };
}

/** The original reply index for the option number the model chose (1-based), or undefined. */
export function replyIndexFor(order: readonly number[], option: number): number | undefined {
  return Number.isInteger(option) && option >= 1 && option <= order.length ? order[option - 1] : undefined;
}
