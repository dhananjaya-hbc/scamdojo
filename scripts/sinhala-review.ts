/**
 * npm run sinhala-review
 *
 * Writes SINHALA_REVIEW.md: every Sinhala string (UI and scam content) next to
 * its English original, so a native speaker can review the translations.
 * Scam files with no Sinhala at all (English-only scenarios from other
 * countries) are left out.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { en } from '../src/i18n/strings/en';
import { si } from '../src/i18n/strings/si';
import { findScamFiles } from './validate';

type Row = { path: string; en: string; si: string };

const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

function collectUi(enObj: object, siObj: object, prefix = ''): Row[] {
  return Object.entries(enObj).flatMap(([key, value]) => {
    const other = (siObj as Record<string, unknown>)[key];
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') return [{ path, en: value, si: String(other ?? '') }];
    return collectUi(value as object, (other ?? {}) as object, path);
  });
}

function collectScam(node: unknown, path = ''): Row[] {
  if (Array.isArray(node)) return node.flatMap((v, i) => collectScam(v, `${path}[${i}]`));
  if (typeof node !== 'object' || node === null) return [];
  const obj = node as Record<string, unknown>;
  if (typeof obj.en === 'string' && typeof obj.si === 'string') return [{ path, en: obj.en, si: obj.si }];
  return Object.entries(obj).flatMap(([k, v]) => {
    // Steps are easier to find by id than by index.
    const key = typeof obj.id === 'string' && path.endsWith(']') ? `${path.replace(/\[\d+\]$/, '')}.${obj.id}.${k}` : path ? `${path}.${k}` : k;
    return collectScam(v, key);
  });
}

function table(rows: Row[]): string {
  return ['| Key | English | Sinhala |', '| --- | --- | --- |', ...rows.map((r) => `| \`${r.path}\` | ${cell(r.en)} | ${cell(r.si)} |`)].join('\n');
}

export function buildReview(root = resolve('scams')): string {
  const parts = [
    '# Sinhala review',
    '',
    'Every Sinhala string in ScamDojo, next to the English original.',
    'The Sinhala text was drafted without a native-speaker review. Please check that it is',
    'accurate, natural and easy for everyday readers, and open an issue or pull request with fixes.',
    '',
    'This file is generated: run `npm run sinhala-review` after changing any text.',
    '',
    '## User interface',
    '',
    `File: \`src/i18n/strings/si.ts\``,
    '',
    table(collectUi(en, si)),
  ];
  for (const file of findScamFiles(root)) {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    const rows = collectScam(data);
    if (rows.length === 0) continue;
    const name = relative(resolve('.'), file);
    parts.push('', `## ${data.title?.en ?? data.id}`, '', `File: \`${name}\``, '', table(rows));
  }
  return parts.join('\n') + '\n';
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  writeFileSync(join(process.cwd(), 'SINHALA_REVIEW.md'), buildReview());
  console.log('Wrote SINHALA_REVIEW.md');
}
