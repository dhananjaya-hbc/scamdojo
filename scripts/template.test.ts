import { readFileSync } from 'node:fs';
import { validateScam } from '../src/engine/validate';

describe('scams/_template.json', () => {
  const template = JSON.parse(readFileSync('scams/_template.json', 'utf8'));

  it('is a complete scam except for the placeholder source', () => {
    expect(validateScam(template).map((i) => i.code)).toEqual(['bad-source']);
  });

  it('is skipped by npm run validate and the site', async () => {
    const { findScamFiles } = await import('./validate');
    expect(findScamFiles('scams').some((f) => f.includes('_template'))).toBe(false);
  });
});
