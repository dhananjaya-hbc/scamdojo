import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import fixture from './fixtures/valid/lk/fixture-ok.json';
import { buildReview } from './sinhala-review';

describe('SINHALA_REVIEW.md', () => {
  it('is up to date (run `npm run sinhala-review` if this fails)', () => {
    expect(readFileSync('SINHALA_REVIEW.md', 'utf8')).toBe(buildReview());
  });

  it('lists scam text and UI text with both languages', () => {
    const review = buildReview();
    expect(review).toContain('| `tagline` | Practise on fake scams. Spot the real ones. |');
    expect(review).toContain('`steps.sms.messages[0].text`');
  });

  it('leaves out scam files that have no Sinhala', () => {
    const root = mkdtempSync(join(tmpdir(), 'scamdojo-review-'));
    try {
      mkdirSync(join(root, 'lk'));
      mkdirSync(join(root, 'us'));
      writeFileSync(join(root, 'lk', 'lk-test.json'), JSON.stringify({ ...fixture, id: 'lk-test', title: { en: 'Translated', si: 'පරිවර්තනය' } }));
      const englishOnly = JSON.parse(JSON.stringify(fixture), (key, v) => (key === 'si' ? undefined : v));
      writeFileSync(join(root, 'us', 'us-test.json'), JSON.stringify({ ...englishOnly, id: 'us-test', country: 'us', title: { en: 'English only' } }));

      const review = buildReview(root);
      expect(review).toContain('## Translated');
      expect(review).not.toContain('## English only');
      expect(review).not.toContain('us-test.json');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

