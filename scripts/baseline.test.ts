import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildReport, RUNS } from './baseline';

const fixture = join(import.meta.dirname, 'fixtures', 'valid', 'lk', 'fixture-ok.json');

describe('buildReport', () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'baseline-'));
    const scam = JSON.parse(readFileSync(fixture, 'utf8'));
    for (const [country, id, isScam] of [['lk', 'lk-one', true], ['us', 'us-two', false]] as const) {
      mkdirSync(join(root, country), { recursive: true });
      writeFileSync(join(root, country, `${id}.json`), JSON.stringify({ ...scam, id, country, isScam }));
    }
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('lists each scenario with every player’s endings', () => {
    const report = buildReport(root);
    expect(report).toContain('2 scenario(s)');
    expect(report).toMatch(/lk-one\s+scam\s+safe\s+scammed\s+safe \d+/);
    expect(report).toMatch(/us-two\s+genuine\s+safe\s+scammed\s+safe \d+/);
    expect(report).toContain(`Random (${RUNS} games)`);
  });

  it('prints each player’s scores and the score to beat', () => {
    const report = buildReport(root);
    expect(report).toMatch(/Always first\s+100%\s+100%\s+100%\s+2/);
    expect(report).toMatch(/Always last\s+0%\s+0%\s+0%\s+2/);
    expect(report).toMatch(/Random\s+\d+%\s+\d+%\s+\d+%\s+200/);
    expect(report).toMatch(/Any AI model must beat the random player's balanced score \(\d+%\)\./);
  });

  it('gives the same report every time', () => {
    expect(buildReport(root)).toBe(buildReport(root));
  });
});
