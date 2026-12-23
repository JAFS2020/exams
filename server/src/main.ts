import { serve } from '@hono/node-server';
import results from '../../ai/results.json' with { type: 'json' };
import { loadModel } from '../../ai/src/node-model.ts';
import { createApp } from './app.ts';
import { connect } from './node-database.ts';
import { addSampleExam } from './sample-exam.ts';

const { DATABASE_URL, NODE_ENV, PORT = '4600' } = process.env;
if (!DATABASE_URL) throw new Error('Set DATABASE_URL to a PostgreSQL database.');
// The name of the teacher comes from a header. That is not a login.
if (NODE_ENV === 'production')
  throw new Error('Connect an identity provider before running in production.');

const { db, close } = await connect(DATABASE_URL);
await addSampleExam(db);
const app = createApp({
  db,
  readMeaning: await loadModel(),
  minimumLikeness: results.meaning.minimum,
});
const server = serve(
  { fetch: app.fetch, port: Number(PORT), hostname: '127.0.0.1' },
  ({ port }) => {
    console.log(`Exams: http://127.0.0.1:${port}/openapi.json`);
  },
);

process.once('SIGTERM', () => server.close(() => void close()));
