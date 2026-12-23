import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import data from '../../ai/answers.json' with { type: 'json' };
import results from '../../ai/results.json' with { type: 'json' };
import { loadModel } from '../../ai/src/node-model.ts';
import { createApp } from '../src/app.ts';
import { describeApi } from '../src/describe-api.ts';
import type { Case } from '../src/exams.ts';
import { addSampleExam, SAMPLE_EXAM } from '../src/sample-exam.ts';
import { openBrowserDatabase, openServerDatabase, type TestDatabase } from './databases.ts';

const SERVER = process.env.EXAMS_DATABASE;
if (process.env.CI && !SERVER) throw new Error('The tests of the server need EXAMS_DATABASE.');

const sky = data.questions.find(({ text }) => text === 'Why is the sky blue?')!;
const TEACHER = { 'X-Demo-Teacher': 'Rosa' };

/** The same promises for both databases. If one behaves in another way, a test fails. */
describe.each([
  { name: 'PostgreSQL in the browser', open: openBrowserDatabase, isAvailable: true },
  { name: 'PostgreSQL server', open: () => openServerDatabase(SERVER!), isAvailable: !!SERVER },
])('$name', ({ open, isAvailable }) => {
  describe.runIf(isAvailable)('exams', () => {
    let database: TestDatabase;
    let app: ReturnType<typeof createApp>;

    beforeAll(async () => {
      database = await open();
      await addSampleExam(database.db);
      app = createApp({
        db: database.db,
        readMeaning: await loadModel(),
        minimumLikeness: results.meaning.minimum,
      });
    }, 60_000);
    afterAll(() => database?.close());

    const send = (
      method: string,
      path: string,
      body?: unknown,
      headers: Record<string, string> = {},
    ) =>
      app.request(path, {
        method,
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    const start = async (student: string) =>
      (await (await send('POST', `/api/exams/${SAMPLE_EXAM}/attempts`, { student })).json()) as {
        id: string;
        answers: { text: string }[];
      };
    const save = (attempt: string, text: string, revision: number, question = 1) =>
      send('PUT', `/api/attempts/${attempt}/answers/${question}`, { text, revision });
    const handIn = (attempt: string) => send('POST', `/api/attempts/${attempt}/submission`);
    const review = async () =>
      (await (
        await send('POST', `/api/exams/${SAMPLE_EXAM}/reviews`, undefined, TEACHER)
      ).json()) as {
        opened: number;
      };
    const cases = async () =>
      (await (
        await send('GET', `/api/exams/${SAMPLE_EXAM}/cases`, undefined, TEACHER)
      ).json()) as Case[];

    it('returns to the same attempt with everything that was saved', async () => {
      const { id } = await start('Returns');
      await save(id, 'Half an ans', 1);
      expect(await start('Returns')).toMatchObject({
        id,
        answers: [{ question: 1, text: 'Half an ans' }],
      });
    });

    it('opens one attempt when the button is pressed twenty times', async () => {
      const attempts = await Promise.all(Array.from({ length: 20 }, () => start('Nervous')));
      expect(new Set(attempts.map(({ id }) => id)).size).toBe(1);
    });

    it('ignores an old save that arrives late', async () => {
      const { id } = await start('Slow network');
      await save(id, 'The whole answer', 2);
      expect(await (await save(id, 'The who', 1)).json()).toEqual({ isLatest: false });
      expect((await start('Slow network')).answers[0]?.text).toBe('The whole answer');
    });

    it('does not accept changes after the exam is handed in', async () => {
      const { id } = await start('Too late');
      await save(id, 'Final', 1);
      await handIn(id);
      expect((await save(id, 'Better', 2)).status).toBe(409);
      expect((await start('Too late')).answers[0]?.text).toBe('Final');
    });

    it('keeps the first time when it is handed in twice', async () => {
      const { id } = await start('Twice');
      const first = await (await handIn(id)).json();
      expect(await (await handIn(id)).json()).toEqual(first);
    });

    it('receives 600 students at once, each one twice, and loses nobody', async () => {
      const students = Array.from({ length: 600 }, (_, index) => `Student ${index}`);
      const attempts = await Promise.all([...students, ...students].map(start));
      const ids = [...new Set(attempts.map(({ id }) => id))];
      const answers = await Promise.all([...ids, ...ids].map(handIn));
      expect(ids).toHaveLength(600);
      expect(answers.every(({ status }) => status === 200)).toBe(true);
    }, 60_000);

    it('finds a reworded copy, leaves honest answers alone and lets a person decide', async () => {
      const copy = sky.copies[2]!;
      for (const [student, text] of [
        ['Original', sky.answers[copy.of]!],
        ['Copied', copy.text],
        ['Honest', sky.answers[2]!],
      ] as const) {
        const { id } = await start(student);
        await save(id, text, 1);
        await handIn(id);
      }

      expect(await review()).toEqual({ opened: 1 });
      expect(await review()).toEqual({ opened: 0 });

      const [found] = await cases();
      expect([found!.first.student, found!.second.student].sort()).toEqual(['Copied', 'Original']);
      expect(found).toMatchObject({ question: 1, decision: null });

      const decide = (decision: string) =>
        send('PUT', `/api/cases/${found!.id}/decision`, { decision }, TEACHER);
      expect((await decide('fine')).status).toBe(200);
      expect((await decide('copied')).status).toBe(409);
      expect((await cases())[0]).toMatchObject({ decision: 'fine', decidedBy: 'Rosa' });
    }, 60_000);

    it('does not read an exam that is not handed in', async () => {
      const { id } = await start('Still writing');
      // The same words as a copy that was already found.
      await save(id, sky.copies[2]!.text, 1);
      expect(await review()).toEqual({ opened: 0 });
      await handIn(id);
      expect(await review()).toEqual({ opened: 2 });
    });

    it('keeps students out of the cases', async () => {
      expect((await send('GET', `/api/exams/${SAMPLE_EXAM}/cases`)).status).toBe(403);
      expect((await send('POST', `/api/exams/${SAMPLE_EXAM}/reviews`)).status).toBe(403);
    });

    it('treats an attack in the name as a name', async () => {
      const name = `'); DROP TABLE answers; --`;
      expect(await start(name)).toMatchObject({ student: name });
      expect((await start('Returns')).answers).toHaveLength(1);
    });

    it.each([
      ['an empty name', 'POST', `/api/exams/${SAMPLE_EXAM}/attempts`, { student: ' ' }, 400],
      ['no body', 'POST', `/api/exams/${SAMPLE_EXAM}/attempts`, undefined, 400],
      ['an exam that is not an id', 'POST', '/api/exams/1/attempts', { student: 'Ana' }, 400],
      [
        'an exam that does not exist',
        'POST',
        `/api/exams/${crypto.randomUUID()}/attempts`,
        { student: 'Ana' },
        404,
      ],
      [
        'an attempt that does not exist',
        'POST',
        `/api/attempts/${crypto.randomUUID()}/submission`,
        undefined,
        404,
      ],
      ['an address that does not exist', 'GET', '/api/nothing', undefined, 404],
      [
        'too much text',
        'POST',
        `/api/exams/${SAMPLE_EXAM}/attempts`,
        { student: 'a'.repeat(20_000) },
        413,
      ],
    ])('answers %s without breaking', async (_, method, path, body, status) => {
      expect((await send(method, path, body)).status).toBe(status);
    });

    it('rejects a question that is not in the exam', async () => {
      const { id } = await start('Returns');
      expect((await save(id, 'text', 1, 9)).status).toBe(404);
    });
  });
});

it('publishes the contract that the code follows', async () => {
  const published = await readFile(new URL('../../docs/api/openapi.json', import.meta.url), 'utf8');
  expect(published, 'Run: npm run openapi').toBe(await describeApi());
});
