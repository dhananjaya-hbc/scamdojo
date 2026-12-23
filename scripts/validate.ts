/**
 * npm run validate [-- <scams-dir>]
 *
 * Checks every scams/<country>/<scam-id>.json file. Files and folders whose
 * names start with "_" (like _template.json) are skipped.
 * Exits with code 1 if any file has a problem.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { validateCollection, validateScam, type Issue } from '../src/engine/validate';

export interface FileReport {
  file: string;
  issues: Issue[];
}

export function findScamFiles(root: string): string[] {
  const files: string[] = [];
  for (const country of readdirSync(root).sort()) {
    if (country.startsWith('_') || country.startsWith('.')) continue;
    const dir = join(root, country);
    if (!statSync(dir).isDirectory()) continue;
    for (const name of readdirSync(dir).sort()) {
      if (name.endsWith('.json') && !name.startsWith('_')) files.push(join(dir, name));
    }
  }
  return files;
}

export function validateDirectory(root: string): FileReport[] {
  const parsed: { file: string; data: unknown }[] = [];
  const reports = new Map<string, Issue[]>();

  for (const path of findScamFiles(root)) {
    const file = relative(process.cwd(), path);
    let data: unknown;
    try {
      data = JSON.parse(readFileSync(path, 'utf8'));
    } catch (err) {
      reports.set(file, [{ code: 'schema', path: '', message: `Invalid JSON: ${(err as Error).message}` }]);
      continue;
    }
    parsed.push({ file, data });
    reports.set(
      file,
      validateScam(data, { fileId: basename(path, '.json'), folder: basename(resolve(path, '..')) }),
    );
  }

  for (const [file, issues] of validateCollection(parsed)) {
    reports.get(file)!.push(...issues);
  }
  return [...reports].map(([file, issues]) => ({ file, issues }));
}

function main() {
  const root = resolve(process.argv[2] ?? 'scams');
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    console.error(`Folder not found: ${relative(process.cwd(), root) || root}`);
    process.exitCode = 1;
    return;
  }
  const reports = validateDirectory(root);
  let problems = 0;

  for (const { file, issues } of reports) {
    if (issues.length === 0) {
      console.log(`✔ ${file}`);
      continue;
    }
    problems += issues.length;
    console.log(`✘ ${file}`);
    for (const i of issues) console.log(`    [${i.code}] ${i.path ? i.path + ': ' : ''}${i.message}`);
  }

  if (reports.length === 0) console.log(`No scam files found in ${relative(process.cwd(), root) || '.'}.`);
  console.log(`\n${reports.length} file(s), ${problems} problem(s).`);
  process.exitCode = problems > 0 ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) main();
