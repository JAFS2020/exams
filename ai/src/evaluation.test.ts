import { expect, it } from 'vitest';
import data from '../answers.json' with { type: 'json' };
import published from '../results.json' with { type: 'json' };
import { chooseMinimum, comparePairs, type Question, scoreOf } from './evaluation.ts';
import { loadModel } from './node-model.ts';

it('finds the copies as well as the page says, on questions it was not tuned with', async () => {
  const pairs = await comparePairs(data.questions as Question[], await loadModel());
  const unseen = pairs.filter(({ set }) => set === 'test');
  const minimum = chooseMinimum(pairs, 'byMeaning');

  expect(minimum).toBeCloseTo(published.meaning.minimum, 1);
  const { found, falseAlarms } = scoreOf(unseen, 'byMeaning', published.meaning.minimum);
  expect(found).toBeGreaterThanOrEqual(published.meaning.found - 1);
  expect(falseAlarms).toBeLessThanOrEqual(published.meaning.falseAlarms + 1);
}, 60_000);
