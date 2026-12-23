import data from '../../ai/answers.json';
import results from '../../ai/results.json';

export { results };

const sky = data.questions.find(({ text }) => text === 'Why is the sky blue?')!;

/** A copy that shares few words with its original. It was not used to choose the limits. */
const copy = sky.copies.find(({ of }) => of === 4)!;

export const ELENA = { question: sky.text, answer: sky.answers[copy.of]! };
export const REWORDED = copy.text;
export const HONEST = sky.answers.slice(0, 3);

const NAMES = ['Ada', 'Bruno', 'Carla', 'Diego', 'Elena', 'Fabio', 'Gina', 'Hugo'];

/** Eight students with the three questions of the exam. */
export const CLASS = NAMES.map((student, index) => ({
  student,
  answers: data.questions
    .filter(({ set }) => set === 'test')
    .slice(0, 3)
    .map(({ answers, copies }) => answers[index] ?? copies[index - answers.length]!.text),
}));

export const percent = (share: number) => `${Math.round(Math.max(0, share) * 100)}%`;
