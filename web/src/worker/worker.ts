import results from '../../../ai/results.json';
import { likeness } from '../../../ai/src/similarity.ts';
import { createApp } from '../../../server/src/app.ts';
import { openDatabase } from './database.ts';
import type { FromWorker, HttpAnswer, Question } from './messages.ts';
import { openModel } from './model.ts';

const reply = (message: FromWorker) => postMessage(message);

async function readMeaning(texts: readonly string[]): Promise<number[][]> {
  const model = await openModel((loaded) => reply({ loaded }));
  const meanings = await model([...texts], { pooling: 'mean', normalize: true });
  return meanings.tolist() as number[][];
}

/** The same server that runs in Node.js, with the same queries. */
async function openServer() {
  const db = await openDatabase();
  return { db, app: createApp({ db, readMeaning, minimumLikeness: results.meaning.minimum }) };
}

let server: ReturnType<typeof openServer> | undefined;
const getServer = () => (server ??= openServer());

async function answer(question: Question): Promise<unknown> {
  switch (question.kind) {
    case 'warm-up':
      await readMeaning(['ready']);
      return null;
    case 'compare': {
      const [a, b] = await readMeaning(question.texts);
      return likeness(a!, b!);
    }
    case 'clear-crowd': {
      const { db } = await getServer();
      await db.query("DELETE FROM attempts WHERE student LIKE 'Student %'");
      // Gives the space back, so ringing many times does not grow the memory.
      await db.query('VACUUM attempts');
      return null;
    }
    case 'http': {
      const { app } = await getServer();
      const { method, path, body, teacher } = question;
      const response = await app.request(path, {
        method,
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(teacher === undefined ? {} : { 'X-Demo-Teacher': teacher }),
        },
        ...(body === undefined ? {} : { body }),
      });
      return { status: response.status, body: await response.json() } satisfies HttpAnswer;
    }
  }
}

addEventListener('message', ({ data }: MessageEvent<{ id: number; question: Question }>) => {
  answer(data.question).then(
    (result) => reply({ id: data.id, answer: result }),
    (error: unknown) => reply({ id: data.id, error: String(error) }),
  );
});
