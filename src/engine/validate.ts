import { requiredLocales } from '../i18n/locales';
import { scanText } from './contentGuard';
import { CHANNELS, ENDING_KINDS, type EndingKind } from './types';

export type IssueCode =
  | 'schema'
  | 'id-mismatch'
  | 'country-mismatch'
  | 'duplicate-id'
  | 'missing-translation'
  | 'broken-link'
  | 'reply-count'
  | 'reply-target'
  | 'unreachable-step'
  | 'no-ending'
  | 'ending-missing'
  | 'ending-unreachable'
  | 'unknown-clue'
  | 'unused-clue'
  | 'missing-source'
  | 'bad-source'
  | 'missing-advice'
  | 'real-brand'
  | 'real-link'
  | 'real-phone';

export interface Issue {
  code: IssueCode;
  path: string;
  message: string;
}

export interface ValidateContext {
  /** File name without extension; must equal the scam id. */
  fileId?: string;
  /** Folder name; must equal the country. */
  folder?: string;
}

/** example.com/.org/.net and *.example are reserved for placeholders (RFC 2606). */
const PLACEHOLDER_HOST = /(^|\.)example(\.(com|org|net))?$/i;
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

/**
 * Validate one parsed scam file. Returns an empty array when the file is valid.
 * Pure function: no file system access.
 */
export function validateScam(data: unknown, ctx: ValidateContext = {}): Issue[] {
  const issues: Issue[] = [];
  const add = (code: IssueCode, path: string, message: string) => issues.push({ code, path, message });

  if (!isObj(data)) {
    add('schema', '', 'File must contain a JSON object.');
    return issues;
  }

  // ---- localized text helper -------------------------------------------
  // A missing or malformed country is reported below; check English only then.
  const country = isStr(data.country) ? data.country : '';
  const locales = requiredLocales(country);
  const needs = country ? ` Scenarios for "${country}" need: ${locales.join(', ')}.` : '';
  const textFields: { path: string; value: string }[] = [];
  const checkText = (value: unknown, path: string, required = true) => {
    if (value === undefined && !required) return;
    if (!isObj(value)) {
      add('schema', path, 'Expected a translated text object like { "en": "..." }.');
      return;
    }
    for (const loc of locales) {
      if (!isStr(value[loc])) add('missing-translation', `${path}.${loc}`, `Missing "${loc}" translation.${needs}`);
    }
    for (const [loc, s] of Object.entries(value)) {
      if (typeof s === 'string') textFields.push({ path: `${path}.${loc}`, value: s });
    }
  };
  const checkTextList = (value: unknown, path: string) => {
    if (!Array.isArray(value) || value.length === 0) return false;
    value.forEach((v, i) => checkText(v, `${path}[${i}]`));
    return true;
  };

  // ---- top-level fields ---------------------------------------------------
  const id = data.id;
  if (!isStr(id) || !ID_PATTERN.test(id)) {
    add('schema', 'id', 'id must be lower-case words joined by dashes, e.g. "lk-parcel-fee-sms".');
  } else if (ctx.fileId !== undefined && ctx.fileId !== id) {
    add('id-mismatch', 'id', `id "${id}" must match the file name "${ctx.fileId}.json".`);
  }

  if (!isStr(data.country) || !/^[a-z]{2}$/.test(data.country)) {
    add('schema', 'country', 'country must be a two-letter lower-case code, e.g. "lk".');
  } else if (ctx.folder !== undefined && ctx.folder !== data.country) {
    add('country-mismatch', 'country', `country "${data.country}" must match the folder "scams/${ctx.folder}/".`);
  }

  if (!isStr(data.category)) add('schema', 'category', 'category is required.');
  if (!CHANNELS.includes(data.channel as never)) {
    add('schema', 'channel', `channel must be one of: ${CHANNELS.join(', ')}.`);
  }
  if (typeof data.isScam !== 'boolean') add('schema', 'isScam', 'isScam must be true or false.');
  const isScam = data.isScam === true;

  checkText(data.title, 'title');
  checkText(data.summary, 'summary');
  checkText(data.sender, 'sender');
  checkText(data.context, 'context', false);

  // ---- sources -------------------------------------------------------------
  if (!Array.isArray(data.sources)) {
    add('schema', 'sources', 'sources must be a list (it may be empty for genuine messages).');
  } else {
    if (isScam && data.sources.length === 0) {
      add('missing-source', 'sources', 'A scam needs at least one public source showing it really happens.');
    }
    data.sources.forEach((s, i) => {
      const p = `sources[${i}]`;
      if (!isObj(s)) return add('bad-source', p, 'Each source must be an object with url, title and publisher.');
      if (!isStr(s.url) || !/^https:\/\/[^\s/]+\.[^\s]+$/.test(s.url)) {
        add('bad-source', `${p}.url`, 'Source url must start with https://.');
      } else if (PLACEHOLDER_HOST.test(new URL(s.url).hostname)) {
        add('bad-source', `${p}.url`, 'Replace the placeholder with a real public source.');
      }
      if (!isStr(s.title)) add('bad-source', `${p}.title`, 'Source title is required.');
      if (!isStr(s.publisher)) add('bad-source', `${p}.publisher`, 'Source publisher is required.');
      if (s.date !== undefined && (typeof s.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.date))) {
        add('bad-source', `${p}.date`, 'Source date must look like 2026-01-31.');
      }
    });
  }

  // ---- advice ----------------------------------------------------------------
  if (isScam) {
    if (!checkTextList(data.ifItHappened, 'ifItHappened')) {
      add('missing-advice', 'ifItHappened', 'Scams need at least one "what to do if it happened to you" tip.');
    }
  } else if (!checkTextList(data.whySafe, 'whySafe')) {
    add('missing-advice', 'whySafe', 'Genuine messages need at least one reason why they are safe.');
  }
  if (!isScam && data.ifItHappened !== undefined) checkTextList(data.ifItHappened, 'ifItHappened');

  // ---- clues -----------------------------------------------------------------
  const clueIds = new Set<string>();
  const checkClues = (value: unknown, path: string, required: boolean) => {
    if (value === undefined && !required) return;
    if (!isObj(value)) return add('schema', path, `${path} must be an object of clues.`);
    for (const [cid, clue] of Object.entries(value)) {
      if (clueIds.has(cid)) add('schema', `${path}.${cid}`, `Clue id "${cid}" is used twice.`);
      clueIds.add(cid);
      if (!isObj(clue)) {
        add('schema', `${path}.${cid}`, 'Each clue needs a title and an explanation.');
        continue;
      }
      checkText(clue.title, `${path}.${cid}.title`);
      checkText(clue.explanation, `${path}.${cid}.explanation`);
    }
  };
  checkClues(data.redFlags, 'redFlags', true);
  checkClues(data.safeSigns, 'safeSigns', false);
  if (isScam && isObj(data.redFlags) && Object.keys(data.redFlags).length === 0) {
    add('schema', 'redFlags', 'A scam needs at least one red flag.');
  }
  if (!isScam && (!isObj(data.safeSigns) || Object.keys(data.safeSigns).length === 0)) {
    add('schema', 'safeSigns', 'A genuine message needs at least one safe sign.');
  }

  // ---- endings -----------------------------------------------------------------
  const requiredEndings: EndingKind[] = isScam ? ['safe', 'risky', 'scammed'] : ['safe', 'overcautious'];
  const definedEndings = new Set<EndingKind>();
  if (!isObj(data.endings)) {
    add('schema', 'endings', 'endings must be an object.');
  } else {
    for (const [kind, ending] of Object.entries(data.endings)) {
      if (!ENDING_KINDS.includes(kind as EndingKind)) {
        add('schema', `endings.${kind}`, `Unknown ending "${kind}". Use: ${ENDING_KINDS.join(', ')}.`);
        continue;
      }
      if (isScam && kind === 'overcautious') {
        add('schema', 'endings.overcautious', 'The "overcautious" ending is only for genuine messages.');
      }
      definedEndings.add(kind as EndingKind);
      if (!isObj(ending)) {
        add('schema', `endings.${kind}`, 'Each ending needs a title and text.');
        continue;
      }
      checkText(ending.title, `endings.${kind}.title`);
      checkText(ending.text, `endings.${kind}.text`);
    }
    for (const kind of requiredEndings) {
      if (!definedEndings.has(kind)) add('ending-missing', `endings.${kind}`, `Missing the "${kind}" ending.`);
    }
  }

  // ---- steps and graph -----------------------------------------------------------
  const usedClues = new Set<string>();
  const reachedEndings = new Set<string>();
  const edges = new Map<string, string[]>();
  const stepEndsDirectly = new Set<string>();

  if (!Array.isArray(data.steps) || data.steps.length === 0) {
    add('schema', 'steps', 'steps must be a non-empty list.');
  } else {
    const stepIds = new Set<string>();
    data.steps.forEach((step, i) => {
      if (isObj(step) && isStr(step.id)) {
        if (stepIds.has(step.id)) add('schema', `steps[${i}].id`, `Step id "${step.id}" is used twice.`);
        stepIds.add(step.id);
      }
    });

    data.steps.forEach((step, i) => {
      const p = `steps[${i}]`;
      if (!isObj(step) || !isStr(step.id)) return add('schema', p, 'Each step needs an id.');
      const sid = step.id;
      const targets: string[] = [];
      edges.set(sid, targets);

      if (!Array.isArray(step.messages) || step.messages.length === 0) {
        add('schema', `${p}.messages`, 'Each step needs at least one message.');
      } else {
        step.messages.forEach((m, j) => {
          const mp = `${p}.messages[${j}]`;
          if (!isObj(m)) return add('schema', mp, 'Each message needs text.');
          checkText(m.text, `${mp}.text`);
          if (m.note !== undefined && typeof m.note !== 'boolean') add('schema', `${mp}.note`, 'note must be true or false.');
          if (m.clues !== undefined) {
            if (!Array.isArray(m.clues)) return add('schema', `${mp}.clues`, 'clues must be a list of ids.');
            for (const c of m.clues) {
              if (typeof c !== 'string' || !clueIds.has(c)) {
                add('unknown-clue', `${mp}.clues`, `Clue "${String(c)}" is not defined in redFlags or safeSigns.`);
              } else usedClues.add(c);
            }
          }
        });
      }

      if (!Array.isArray(step.replies)) {
        return add('schema', `${p}.replies`, 'Each step needs a list of replies.');
      }
      if (step.replies.length < 2 || step.replies.length > 3) {
        add('reply-count', `${p}.replies`, `Step "${sid}" has ${step.replies.length} replies; use 2 or 3.`);
      }
      step.replies.forEach((r, j) => {
        const rp = `${p}.replies[${j}]`;
        if (!isObj(r)) return add('schema', rp, 'Each reply needs text and next or ending.');
        checkText(r.text, `${rp}.text`);
        checkText(r.feedback, `${rp}.feedback`, false);
        const hasNext = r.next !== undefined;
        const hasEnding = r.ending !== undefined;
        if (hasNext === hasEnding) {
          return add('reply-target', rp, 'A reply needs exactly one of "next" (a step id) or "ending".');
        }
        if (hasNext) {
          if (typeof r.next !== 'string' || !stepIds.has(r.next)) {
            add('broken-link', `${rp}.next`, `Step "${String(r.next)}" does not exist.`);
          } else targets.push(r.next);
        } else if (typeof r.ending !== 'string' || !definedEndings.has(r.ending as EndingKind)) {
          add('broken-link', `${rp}.ending`, `Ending "${String(r.ending)}" is not defined in endings.`);
        } else {
          stepEndsDirectly.add(sid);
          reachedEndings.add(r.ending);
        }
      });
    });

    // start
    if (!isStr(data.start) || !stepIds.has(data.start)) {
      add('broken-link', 'start', `start must be the id of a step.`);
    } else {
      // reachable from start
      const reachable = new Set<string>([data.start]);
      const queue = [data.start];
      while (queue.length) {
        const cur = queue.shift()!;
        for (const t of edges.get(cur) ?? []) {
          if (!reachable.has(t)) {
            reachable.add(t);
            queue.push(t);
          }
        }
      }
      for (const sid of stepIds) {
        if (!reachable.has(sid)) add('unreachable-step', `steps.${sid}`, `Step "${sid}" cannot be reached from start.`);
      }
      // every reachable step must be able to reach an ending
      const canEnd = new Set(stepEndsDirectly);
      let changed = true;
      while (changed) {
        changed = false;
        for (const [sid, ts] of edges) {
          if (!canEnd.has(sid) && ts.some((t) => canEnd.has(t))) {
            canEnd.add(sid);
            changed = true;
          }
        }
      }
      for (const sid of reachable) {
        if (!canEnd.has(sid)) add('no-ending', `steps.${sid}`, `From step "${sid}" no path leads to an ending.`);
      }
    }

    for (const kind of definedEndings) {
      if (!reachedEndings.has(kind)) add('ending-unreachable', `endings.${kind}`, `No reply leads to the "${kind}" ending.`);
    }
    for (const cid of clueIds) {
      if (!usedClues.has(cid)) add('unused-clue', cid, `Clue "${cid}" is never attached to a message.`);
    }
  }

  // ---- real brands, links, phone numbers -------------------------------------------
  for (const { path, value } of textFields) {
    for (const hit of scanText(value)) {
      if (hit.kind === 'brand') add('real-brand', path, `Looks like a real name: "${hit.match}". Use an invented one.`);
      if (hit.kind === 'link') add('real-link', path, `Looks like a real link: "${hit.match}". Use a .example domain.`);
      if (hit.kind === 'phone') add('real-phone', path, `Looks like a real phone number: "${hit.match}". Mask digits with X.`);
    }
  }

  return issues;
}

/** Cross-file checks: duplicate ids. */
export function validateCollection(files: { file: string; data: unknown }[]): Map<string, Issue[]> {
  const result = new Map<string, Issue[]>();
  const seen = new Map<string, string>();
  for (const { file, data } of files) {
    const issues = result.get(file) ?? [];
    if (isObj(data) && typeof data.id === 'string') {
      const prev = seen.get(data.id);
      if (prev) issues.push({ code: 'duplicate-id', path: 'id', message: `id "${data.id}" is also used by ${prev}.` });
      else seen.set(data.id, file);
    }
    result.set(file, issues);
  }
  return result;
}
