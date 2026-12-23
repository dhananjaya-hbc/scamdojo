import type { Scam } from '../engine/types';

// Every scams/<country>/<id>.json file is bundled at build time.
const modules = import.meta.glob<Scam>('../../scams/*/*.json', { eager: true, import: 'default' });

export const SCAMS: Scam[] = Object.entries(modules)
  .filter(([path]) => !path.split('/').pop()!.startsWith('_'))
  .map(([, scam]) => scam)
  .sort((a, b) => a.id.localeCompare(b.id));

export function findScam(id: string): Scam | undefined {
  return SCAMS.find((s) => s.id === id);
}
