/**
 * Reply order. Scenario files list the safe reply first more often than not,
 * so the game shows each step's replies in a shuffled order. The order comes
 * from a seed: the same seed and step always give the same order, so a
 * playthrough keeps its order when the screen redraws or the language
 * changes, and tests can fix it.
 *
 * Only the display order changes. Choices are still recorded by their
 * original index in the scenario file.
 */

/** FNV-1a: a small, stable string hash. */
function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a tiny seeded random number generator returning [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The order to display a step's replies in, as original reply indexes.
 * For example `[2, 0, 1]` shows reply 2 first. Always a full permutation of
 * `0..count-1`.
 */
export function replyOrder(count: number, seed: number, stepId: string): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  const random = seededRandom(hashString(stepId) ^ (seed >>> 0));
  // Fisher–Yates shuffle.
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
