/** Chooses the limit with one half of the questions and measures it with the other half. */
import { readFile, writeFile } from 'node:fs/promises';
import { chooseMinimum, comparePairs, type Question, scoreOf } from './evaluation.ts';
import { loadModel } from './node-model.ts';

const file = (name: string) => new URL(`../${name}`, import.meta.url);
const { questions } = JSON.parse(await readFile(file('answers.json'), 'utf8')) as {
  questions: Question[];
};
const pairs = await comparePairs(questions, await loadModel());
const unseen = pairs.filter(({ set }) => set === 'test');
const results = {
  model: 'all-MiniLM-L6-v2, 8 bits',
  meaning: scoreOf(unseen, 'byMeaning', chooseMinimum(pairs, 'byMeaning')),
  words: scoreOf(unseen, 'byWords', chooseMinimum(pairs, 'byWords')),
};
await writeFile(file('results.json'), `${JSON.stringify(results, null, 2)}\n`);
console.table({ meaning: results.meaning, words: results.words });
