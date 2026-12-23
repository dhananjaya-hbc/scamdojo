/**
 * Heuristic checks that keep real brands, links and phone numbers out of
 * scam text. They cannot catch everything — reviewers still check by hand.
 */

/**
 * Real organisations that must not appear in scam *text* (they may appear in
 * `sources`). Lower case, matched on word boundaries. Extend freely.
 */
export const BLOCKED_NAMES: readonly string[] = [
  // couriers / post
  'dhl', 'fedex', 'aramex', 'sri lanka post', 'slpost', 'domex',
  // banks / finance
  'bank of ceylon', 'boc', "people's bank", 'peoples bank', 'commercial bank', 'sampath',
  'hnb', 'hatton national', 'seylan', 'nations trust', 'dfcc', 'central bank',
  'cbsl', 'mastercard', 'paypal', 'ez cash', 'ezcash', 'mcash', 'frimi',
  // telecoms / platforms / shops
  'dialog', 'mobitel', 'hutch', 'airtel', 'whatsapp', 'telegram', 'viber',
  'facebook', 'instagram', 'tiktok', 'youtube', 'google', 'amazon', 'daraz', 'pickme',
  'uber', 'ikman', 'keells', 'cargills',
];

/** Links must use a reserved example domain (RFC 2606): *.example */
const URL_PATTERN = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|lk|net|org|info|xyz|top|io|co|app|site|online|link)\b(?:\/\S*)?/gi;

/** Seven or more digits (allowing spaces/dashes) with no X masking. */
const PHONE_PATTERN = /(?:\+?\d[\s-]?){7,}/g;

export interface GuardHit {
  kind: 'brand' | 'link' | 'phone';
  match: string;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const BRAND_PATTERNS = BLOCKED_NAMES.map(
  (name) => [name, new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(name)}($|[^\\p{L}\\p{N}])`, 'iu')] as const,
);

export function scanText(text: string): GuardHit[] {
  const hits: GuardHit[] = [];
  for (const [name, re] of BRAND_PATTERNS) {
    if (re.test(text)) hits.push({ kind: 'brand', match: name });
  }
  for (const m of text.matchAll(URL_PATTERN)) {
    if (!/\.example\b/i.test(m[0])) hits.push({ kind: 'link', match: m[0] });
  }
  for (const m of text.matchAll(PHONE_PATTERN)) {
    hits.push({ kind: 'phone', match: m[0].trim() });
  }
  return hits;
}
