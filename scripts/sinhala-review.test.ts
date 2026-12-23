import { readFileSync } from 'node:fs';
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
});
