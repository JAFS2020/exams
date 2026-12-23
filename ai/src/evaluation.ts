import type { ReadMeaning } from '../../server/src/ports.ts';
import { likeness, sharedWords } from './similarity.ts';

export interface Question {
  readonly set: 'tune' | 'test';
  readonly text: string;
  readonly answers: readonly string[];
  readonly copies: readonly {
    readonly of: number;
    readonly kind: 'edited' | 'reworded';
    readonly text: string;
  }[];
}

interface Pair {
  readonly set: Question['set'];
  readonly isCopy: boolean;
  readonly byMeaning: number;
  readonly byWords: number;
}

export interface Score {
  readonly minimum: number;
  readonly copies: number;
  readonly found: number;
  readonly honestPairs: number;
  readonly falseAlarms: number;
}

/** Compares every answer with every other one to the same question. */
export async function comparePairs(
  questions: readonly Question[],
  readMeaning: ReadMeaning,
): Promise<Pair[]> {
  const pairs: Pair[] = [];
  for (const { set, answers, copies } of questions) {
    const texts = [
      ...answers.map((text, index) => ({ text, origin: index })),
      ...copies.map(({ text, of }) => ({ text, origin: of })),
    ];
    const meanings = await readMeaning(texts.map(({ text }) => text));
    texts.forEach((a, i) => {
      texts.slice(i + 1).forEach((b, offset) => {
        pairs.push({
          set,
          isCopy: a.origin === b.origin,
          byMeaning: likeness(meanings[i]!, meanings[i + 1 + offset]!),
          byWords: sharedWords(a.text, b.text),
        });
      });
    });
  }
  return pairs;
}

/** The highest limit gives fewer false alarms, so ties go to it. Accusing someone is worse than missing a copy. */
export function chooseMinimum(pairs: readonly Pair[], measure: 'byMeaning' | 'byWords'): number {
  const tune = pairs.filter(({ set }) => set === 'tune');
  const limits = Array.from({ length: 99 }, (_, index) => (index + 1) / 100);
  const quiet = limits.filter((limit) => scoreOf(tune, measure, limit).falseAlarms === 0);
  const best = Math.max(...quiet.map((limit) => scoreOf(tune, measure, limit).found));
  return Math.max(...quiet.filter((limit) => scoreOf(tune, measure, limit).found === best));
}

export function scoreOf(
  pairs: readonly Pair[],
  measure: 'byMeaning' | 'byWords',
  minimum: number,
): Score {
  const copies = pairs.filter(({ isCopy }) => isCopy);
  const honest = pairs.filter(({ isCopy }) => !isCopy);
  const isAlarm = (pair: Pair) => pair[measure] >= minimum;
  return {
    minimum,
    copies: copies.length,
    found: copies.filter(isAlarm).length,
    honestPairs: honest.length,
    falseAlarms: honest.filter(isAlarm).length,
  };
}
