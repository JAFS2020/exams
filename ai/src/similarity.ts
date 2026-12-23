/** The length of each meaning is 1, so the angle between two is the sum of the products. */
export function likeness(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, value, index) => sum + value * (b[index] ?? 0), 0);
}

/** What a simple checker does: the share of words that two texts have in common. */
export function sharedWords(a: string, b: string): number {
  const [first, second] = [wordsOf(a), wordsOf(b)];
  const shared = first.intersection(second).size;
  const all = first.union(second).size;
  return all === 0 ? 0 : shared / all;
}

const wordsOf = (text: string) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
