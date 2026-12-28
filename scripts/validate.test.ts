import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { translationSummary, validateDirectory } from './validate';

const fixtures = join(import.meta.dirname, 'fixtures');

describe('validateDirectory', () => {
  it('accepts a valid scam file', () => {
    const reports = validateDirectory(join(fixtures, 'valid'));
    expect(reports).toHaveLength(1);
    expect(reports[0].issues).toEqual([]);
  });

  const broken = validateDirectory(join(fixtures, 'broken'));
  const codesFor = (name: string) =>
    broken.find((r) => r.file.endsWith(`${name}.json`))!.issues.map((i) => i.code);

  it.each([
    ['missing-translation', 'missing-translation'],
    ['broken-link', 'broken-link'],
    ['unreachable-step', 'unreachable-step'],
    ['no-ending', 'no-ending'],
    ['missing-source', 'missing-source'],
    ['real-brand', 'real-brand'],
    ['id-mismatch', 'id-mismatch'],
    ['reply-count', 'reply-count'],
    ['invalid-json', 'schema'],
  ])('catches %s', (file, code) => {
    expect(codesFor(file)).toContain(code);
  });

  it('reports a problem in every broken file', () => {
    for (const r of broken) expect(r.issues.length, r.file).toBeGreaterThan(0);
  });
});

describe('translationSummary', () => {
  it('counts missing strings by language across files', () => {
    const missing = validateDirectory(join(fixtures, 'broken'));
    expect(translationSummary(missing)).toEqual(['Missing Sinhala: 1 string']);
    expect(translationSummary([...missing, {
      file: 'another.json',
      issues: [
        { code: 'missing-translation', path: 'title.en', message: 'Missing English' },
        { code: 'missing-translation', path: 'title.si', message: 'Missing Sinhala' },
      ],
    }])).toEqual(['Missing English: 1 string', 'Missing Sinhala: 2 strings']);
  });

  it('prints nothing for complete translations, even with unrelated errors', () => {
    expect(translationSummary(validateDirectory(join(fixtures, 'valid')))).toEqual([]);
    expect(translationSummary([{
      file: 'invalid.json',
      issues: [{ code: 'schema', path: 'title.si', message: 'Invalid title' }],
    }])).toEqual([]);
  });
});

describe('npm run validate CLI', () => {
  const run = (dir: string) => {
    try {
      execFileSync('npx', ['tsx', 'scripts/validate.ts', dir], { encoding: 'utf8', stdio: 'pipe' });
      return 0;
    } catch (err) {
      return (err as { status: number }).status;
    }
  };

  it('exits 1 with a clear message when the folder does not exist', () => {
    let stderr = '';
    try {
      execFileSync('npx', ['tsx', 'scripts/validate.ts', join(fixtures, 'missing')], { encoding: 'utf8', stdio: 'pipe' });
    } catch (err) {
      stderr = (err as { stderr: string }).stderr;
      expect((err as { status: number }).status).toBe(1);
    }
    expect(stderr).toContain('Folder not found');
  }, 30_000);

  it('exits 0 for valid files and 1 for broken files', () => {
    expect(run(join(fixtures, 'valid'))).toBe(0);
    expect(run(join(fixtures, 'broken'))).toBe(1);
  }, 30_000);
});
