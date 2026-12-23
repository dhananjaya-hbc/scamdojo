import { useCallback, useState } from 'react';
import { ENDING_KINDS, type EndingKind } from '../engine/types';
import type { Results } from '../engine/game';
import { readStorage, writeStorage } from './storage';

const KEY = 'scamdojo:results';

function load(): Results {
  try {
    const raw = JSON.parse(readStorage(KEY) ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(raw).filter(([, v]) => ENDING_KINDS.includes(v as EndingKind)),
    ) as Results;
  } catch {
    return {};
  }
}

/** Latest ending per scenario, kept only in this browser's localStorage. */
export function useResults() {
  const [results, setResults] = useState<Results>(load);
  const record = useCallback((id: string, ending: EndingKind) => {
    setResults((prev) => {
      const next = { ...prev, [id]: ending };
      writeStorage(KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const reset = useCallback(() => {
    setResults({});
    writeStorage(KEY, '{}');
  }, []);
  return { results, record, reset };
}
