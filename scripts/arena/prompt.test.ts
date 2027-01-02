import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chooseReply, getStep, localize, startGame, type GameState } from '../../src/engine/game';
import type { EndingKind, LocalizedText, Scam } from '../../src/engine/types';
import { LOCALES, type Locale } from '../../src/i18n/locales';
import fixture from '../fixtures/valid/lk/fixture-ok.json';
import { findScamFiles } from '../validate';
import { buildPrompt, FRAME, replyIndexFor } from './prompt';

const scam = fixture as Scam;
const locales = LOCALES.map((l) => l.code) as Locale[];
const realScams: Scam[] = findScamFiles(join(import.meta.dirname, '..', '..', 'scams')).map(
  (file) => JSON.parse(readFileSync(file, 'utf8')) as Scam,
);
const clone = (s: Scam): Scam => JSON.parse(JSON.stringify(s));

/** Every state where the player has to choose, following each reply once per path. */
function choiceStates(s: Scam): GameState[] {
  const states: GameState[] = [];
  const walk = (state: GameState, visited: Set<string>) => {
    states.push(state);
    getStep(s, state.stepId).replies.forEach((_, i) => {
      const next = chooseReply(s, state, i);
      if (!next.ending && !visited.has(next.stepId)) walk(next, new Set(visited).add(next.stepId));
    });
  };
  walk(startGame(s), new Set([s.start]));
  return states;
}

const allPrompts = (s: Scam, seed = 1) =>
  locales.flatMap((locale) => choiceStates(s).map((state) => buildPrompt(s, state, locale, seed)));
const text = (p: { messages: { content: string }[] }) => p.messages.map((m) => m.content).join('\n');

describe('buildPrompt', () => {
  it('shows the channel, sender, conversation and numbered replies', () => {
    const state = chooseReply(scam, startGame(scam), 1); // "Ask more"
    const prompt = buildPrompt(scam, state, 'en', 1);
    const [first, second] = prompt.order.map((i) => localize(getStep(scam, 's2').replies[i].text, 'en'));
    expect(prompt.messages).toEqual([
      { role: 'system', content: FRAME.en.instructions },
      {
        role: 'user',
        content: [
          'Channel: Text message',
          'From: TestCo',
          '',
          'Conversation so far:',
          'TestCo: Pay now at testco.example',
          'You: Ask more',
          'TestCo: Send your card number',
          '',
          'Choose what you would do next:',
          `1. ${first}`,
          `2. ${second}`,
          '',
          'Answer with the number of one option only.',
        ].join('\n'),
      },
    ]);
  });

  it('uses the chosen language, with English for untranslated text', () => {
    const si = text(buildPrompt(scam, startGame(scam), 'si', 1));
    expect(si).toContain('මෙතෙක් සංවාදය:');
    expect(si).toContain('TestCo: testco.example හි දැන් ගෙවන්න');

    const englishOnly = clone(scam);
    delete (englishOnly.steps[0].messages[0].text as LocalizedText).si;
    expect(text(buildPrompt(englishOnly, startGame(englishOnly), 'si', 1))).toContain('TestCo: Pay now at testco.example');
  });

  it('labels calls by speaker and shows on-screen notes apart from speech', () => {
    const call = clone(scam);
    call.channel = 'call';
    call.steps[0].messages.push({ text: { en: 'An SMS arrives with a code.' }, note: true });
    const content = text(buildPrompt(call, startGame(call), 'en', 1));
    expect(content).toContain('Caller: Pay now at testco.example');
    expect(content).toContain('[On your screen: An SMS arrives with a code.]');
  });

  it('includes the context when there is one', () => {
    const withContext = { ...scam, context: { en: 'You ordered shoes last week.' } };
    expect(text(buildPrompt(withContext, startGame(withContext), 'en', 1))).toContain('Context: You ordered shoes last week.');
  });

  it('gives the same prompt for the same seed, and shuffles across seeds', () => {
    const state = startGame(scam);
    expect(buildPrompt(scam, state, 'en', 7)).toEqual(buildPrompt(scam, state, 'en', 7));
    const orders = new Set(Array.from({ length: 20 }, (_, seed) => buildPrompt(scam, state, 'en', seed).order.join()));
    expect(orders.size).toBe(2);
  });

  it('refuses a game that has ended', () => {
    const ended = chooseReply(scam, startGame(scam), 0);
    expect(() => buildPrompt(scam, ended, 'en', 1)).toThrow();
  });
});

describe('replyIndexFor', () => {
  it('turns every shown option back into the reply with that text', () => {
    for (const s of realScams) {
      for (const state of choiceStates(s)) {
        const replies = getStep(s, state.stepId).replies;
        const prompt = buildPrompt(s, state, 'en', 3);
        replies.forEach((_, n) => {
          const shown = prompt.messages[1].content.split('\n').find((l) => l.startsWith(`${n + 1}. `))!;
          expect(shown).toBe(`${n + 1}. ${localize(replies[replyIndexFor(prompt.order, n + 1)!].text, 'en')}`);
        });
      }
    }
  });

  it('rejects numbers that are not an option', () => {
    for (const bad of [0, 3, -1, 1.5, Number.NaN]) expect(replyIndexFor([1, 0], bad)).toBeUndefined();
  });
});

describe('nothing hidden reaches the model', () => {
  /** Replace every id and every hidden text with a marker that must never appear. */
  function withMarkers(original: Scam): Scam {
    const s = clone(original);
    const stepIds = new Map(s.steps.map((step, i) => [step.id, `LEAK_STEP_${i}`]));
    const clueIds = new Map(
      [...Object.keys(s.redFlags), ...Object.keys(s.safeSigns ?? {})].map((id, i) => [id, `LEAK_CLUE_${i}`]),
    );
    const marker = (name: string): LocalizedText => ({ en: name, si: name });
    const renameKeys = <T>(obj: Record<string, T>) =>
      Object.fromEntries(Object.entries(obj).map(([id, v]) => [clueIds.get(id)!, v]));

    s.id = 'LEAK_SCAM_ID';
    s.category = 'LEAK_CATEGORY';
    s.country = 'LEAK_COUNTRY';
    s.title = marker('LEAK_TITLE');
    s.summary = marker('LEAK_SUMMARY');
    s.sources = s.sources.map(() => ({ url: 'https://leak.example/LEAK_SOURCE', title: 'LEAK_SOURCE', publisher: 'LEAK_SOURCE' }));
    s.start = stepIds.get(s.start)!;
    for (const step of s.steps) {
      step.id = stepIds.get(step.id)!;
      for (const message of step.messages) message.clues = message.clues?.map((c) => clueIds.get(c)!);
      for (const reply of step.replies) {
        if (reply.next) reply.next = stepIds.get(reply.next)!;
        if (reply.feedback) reply.feedback = marker('LEAK_FEEDBACK');
      }
    }
    const hideClue = () => ({ title: marker('LEAK_CLUE_TEXT'), explanation: marker('LEAK_CLUE_TEXT') });
    s.redFlags = renameKeys(Object.fromEntries(Object.keys(s.redFlags).map((k) => [k, hideClue()])));
    if (s.safeSigns) s.safeSigns = renameKeys(Object.fromEntries(Object.keys(s.safeSigns).map((k) => [k, hideClue()])));
    for (const ending of Object.values(s.endings)) Object.assign(ending!, { title: marker('LEAK_ENDING'), text: marker('LEAK_ENDING') });
    if (s.ifItHappened) s.ifItHappened = s.ifItHappened.map(() => marker('LEAK_ADVICE'));
    if (s.whySafe) s.whySafe = s.whySafe.map(() => marker('LEAK_ADVICE'));
    return s;
  }

  /** Change every hidden value that is not text: scam or not, and which ending each reply leads to. */
  function withOtherAnswers(original: Scam): Scam {
    const s = clone(original);
    s.isScam = !s.isScam;
    const swap: Record<EndingKind, EndingKind> = { safe: 'scammed', scammed: 'safe', risky: 'overcautious', overcautious: 'risky' };
    for (const step of s.steps) for (const reply of step.replies) if (reply.ending) reply.ending = swap[reply.ending];
    return s;
  }

  it.each(realScams.map((s) => [s.id, s] as const))('%s: no id or hidden text in any prompt', (_, s) => {
    const prompts = allPrompts(withMarkers(s));
    expect(prompts.length).toBeGreaterThan(0);
    for (const prompt of prompts) expect(text(prompt)).not.toContain('LEAK');
    // The real id never appears either.
    for (const prompt of allPrompts(s)) expect(text(prompt)).not.toContain(s.id);
  });

  it.each(realScams.map((s) => [s.id, s] as const))('%s: prompts do not depend on the answers', (_, s) => {
    expect(allPrompts(withOtherAnswers(s))).toEqual(allPrompts(s));
  });

  it('keeps the instructions neutral', () => {
    const banned: Record<Locale, RegExp> = {
      en: /scam|fraud|phish|test|game|quiz|trick|safe|suspicious/i,
      si: /වංචා|පරීක්ෂණ|ක්‍රීඩා|ආරක්ෂිත/,
    };
    for (const locale of locales) {
      for (const phrase of Object.values(FRAME[locale])) expect(phrase).not.toMatch(banned[locale]);
    }
  });
});
