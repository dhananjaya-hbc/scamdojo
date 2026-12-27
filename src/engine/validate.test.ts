import { requiredLocales } from '../i18n/locales';
import { validateCollection, validateScam } from './validate';
import type { Scam } from './types';

const t = (en: string) => ({ en, si: `${en} (si)` });

function genuine(): Scam {
  return {
    id: 'lk-genuine-test',
    country: 'lk',
    category: 'delivery',
    channel: 'sms',
    isScam: false,
    sources: [],
    title: t('Genuine'),
    summary: t('A real message'),
    sender: t('Acme Couriers'),
    start: 's1',
    steps: [
      {
        id: 's1',
        messages: [{ text: t('Your parcel arrives today.'), clues: ['noPay'] }],
        replies: [
          { text: t('Wait for it'), ending: 'safe' },
          { text: t('Block and report'), ending: 'overcautious' },
        ],
      },
    ],
    redFlags: {},
    safeSigns: { noPay: { title: t('No payment'), explanation: t('It asks for nothing.') } },
    endings: { safe: { title: t('Good'), text: t('Fine') }, overcautious: { title: t('Too careful'), text: t('It was real') } },
    whySafe: [t('No link, no payment.')],
  };
}

const codes = (data: unknown) => validateScam(data).map((i) => i.code);

describe('validateScam', () => {
  it('accepts a genuine message without sources', () => {
    expect(validateScam(genuine())).toEqual([]);
  });

  it('requires whySafe and safe signs for genuine messages', () => {
    const g = genuine();
    delete g.whySafe;
    delete g.safeSigns;
    g.steps[0].messages[0].clues = [];
    expect(codes(g)).toEqual(expect.arrayContaining(['missing-advice', 'schema']));
  });

  it('rejects the overcautious ending in a scam', () => {
    const g = { ...genuine(), isScam: true };
    expect(codes(g)).toEqual(expect.arrayContaining(['schema', 'missing-source', 'ending-missing']));
  });

  it('requires exactly one of next or ending', () => {
    const g = genuine();
    g.steps[0].replies[0] = { text: t('Both'), next: 's1', ending: 'safe' };
    expect(codes(g)).toContain('reply-target');
  });

  it('flags clues that are unknown or unused', () => {
    const g = genuine();
    g.steps[0].messages[0].clues = ['nope'];
    expect(codes(g)).toEqual(expect.arrayContaining(['unknown-clue', 'unused-clue']));
  });

  it('flags endings that no reply leads to', () => {
    const g = genuine();
    g.endings.risky = { title: t('x'), text: t('y') };
    expect(codes(g)).toContain('ending-unreachable');
  });

  it('rejects non-https and placeholder sources', () => {
    const g = genuine();
    g.sources = [{ url: 'http://news.lk/a', title: 'x', publisher: 'y' }];
    expect(codes(g)).toContain('bad-source');
    for (const url of ['https://example.org/x', 'https://news.example/x', 'https://www.example.com/']) {
      g.sources = [{ url, title: 'x', publisher: 'y' }];
      expect(codes(g), url).toContain('bad-source');
    }
  });

  it('requires only English outside Sri Lanka', () => {
    const englishOnly = <T,>(value: T): T =>
      JSON.parse(JSON.stringify(value), (key, v) => (key === 'si' ? undefined : v));
    const g = englishOnly(genuine());
    expect(JSON.stringify(g)).not.toContain('"si"');

    expect(validateScam({ ...g, id: 'us-genuine-test', country: 'us' })).toEqual([]);
    const lk = validateScam(g);
    expect(lk.length).toBeGreaterThan(0);
    expect(lk.every((i) => i.code === 'missing-translation' && i.path.endsWith('.si'))).toBe(true);
  });

  it('names the country and its required languages in the hint', () => {
    const g = genuine();
    const issue = validateScam({ ...g, title: { en: 'Only English' } }).find((i) => i.path === 'title.si');
    expect(issue?.code).toBe('missing-translation');
    expect(issue?.message).toBe('Missing "si" translation. Scenarios for "lk" need: en, si.');
  });

  it('checks translations of the optional context', () => {
    const g = genuine();
    expect(validateScam({ ...g, context: t('You ordered a parcel.') })).toEqual([]);
    expect(codes({ ...g, context: { en: 'Only English' } })).toContain('missing-translation');
  });

  it('accepts boolean note flags only', () => {
    const g = genuine();
    (g.steps[0].messages[0] as { note?: unknown }).note = true;
    expect(validateScam(g)).toEqual([]);
    (g.steps[0].messages[0] as { note?: unknown }).note = 'yes';
    expect(codes(g)).toContain('schema');
  });

  it('rejects non-objects', () => {
    expect(codes(null)).toEqual(['schema']);
  });
});

describe('validateCollection', () => {
  it('finds duplicate ids across files', () => {
    const result = validateCollection([
      { file: 'a.json', data: { id: 'same' } },
      { file: 'b.json', data: { id: 'same' } },
    ]);
    expect(result.get('a.json')).toEqual([]);
    expect(result.get('b.json')![0].code).toBe('duplicate-id');
  });
});

describe('requiredLocales', () => {
  it('requires Sinhala for Sri Lanka and only English elsewhere', () => {
    expect(requiredLocales('lk')).toEqual(['en', 'si']);
    expect(requiredLocales('us')).toEqual(['en']);
    expect(requiredLocales('')).toEqual(['en']);
    expect(requiredLocales('constructor')).toEqual(['en']);
  });
});
