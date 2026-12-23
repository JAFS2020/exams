import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';
import type { Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { Exams } from './exams.ts';
import type { Database, ReadMeaning } from './ports.ts';

const MAX_BODY = 16 * 1024;

export interface Parts {
  readonly db: Database;
  readonly readMeaning: ReadMeaning;
  /** From here on, two answers are alike enough for a person to look. */
  readonly minimumLikeness: number;
}

const Id = z.uuid();
const Problem = z.object({ title: z.string() }).openapi('Problem');
const Answer = z
  .object({ question: z.int(), text: z.string(), revision: z.int() })
  .openapi('Answer');
const AttemptBody = z
  .object({
    id: Id,
    student: z.string(),
    submittedAt: z.string().nullable(),
    answers: z.array(Answer),
  })
  .openapi('Attempt');
const Side = z.object({ student: z.string(), text: z.string() });
const CaseBody = z
  .object({
    id: Id,
    question: z.int(),
    likeness: z.number(),
    first: Side,
    second: Side,
    decision: z.enum(['copied', 'fine']).nullable(),
    decidedBy: z.string().nullable(),
  })
  .openapi('Case');

const json = <Schema extends z.ZodType>(schema: Schema) => ({
  content: { 'application/json': { schema } },
});
const answer = <Schema extends z.ZodType>(schema: Schema, description: string) => ({
  ...json(schema),
  description,
});
const problem = (description: string) => answer(Problem, description);
const body = <Schema extends z.ZodType>(schema: Schema) => ({ ...json(schema), required: true });

/** The name comes from a header so anyone can try it. It is not a login. */
const Teacher = z.object({ 'x-demo-teacher': z.string().trim().min(1).max(60) });

/**
 * The whole API, built on web standards: it receives a Request and gives back a Response.
 * That is why the same code runs in Node.js and inside a browser.
 */
export function createApp({ db, readMeaning, minimumLikeness }: Parts) {
  const exams = new Exams(db);
  const app = new OpenAPIHono({
    defaultHook: (result, c) => {
      if (result.success) return undefined;
      const isTeacherMissing = result.target === 'header';
      return isTeacherMissing
        ? c.json({ title: 'Only teachers can do this.' }, 403)
        : c.json({ title: 'The request is not valid.' }, 400);
    },
  });

  app.use(bodyLimit({ maxSize: MAX_BODY, onError: (c) => c.json({ title: 'Too long.' }, 413) }));
  app.use(async (c, next) => {
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Cache-Control', 'no-store');
  });
  app.onError((error, c) => fail(error, c));
  app.notFound((c) => c.json({ title: 'Not found.' }, 404));

  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/exams/{exam}/questions',
      summary: 'Lists the questions',
      request: { params: z.object({ exam: Id }) },
      responses: {
        200: answer(
          z.array(z.object({ position: z.int(), text: z.string() })),
          'The questions in order',
        ),
      },
    }),
    async (c) => c.json(await exams.questions(c.req.valid('param').exam), 200),
  );

  app.openapi(
    createRoute({
      method: 'post',
      path: '/api/exams/{exam}/attempts',
      summary: 'Starts the exam, or returns to it with everything that was saved',
      request: {
        params: z.object({ exam: Id }),
        body: body(z.object({ student: z.string().trim().min(1).max(60) })),
      },
      responses: {
        200: answer(AttemptBody, 'The attempt'),
        404: problem('No such exam, or it is closed'),
      },
    }),
    async (c) => {
      const attempt = await exams.start(c.req.valid('param').exam, c.req.valid('json').student);
      return attempt
        ? c.json(attempt as z.infer<typeof AttemptBody>, 200)
        : c.json({ title: 'This exam is not open.' }, 404);
    },
  );

  app.openapi(
    createRoute({
      method: 'put',
      path: '/api/attempts/{attempt}/answers/{question}',
      summary: 'Saves an answer. An older revision never replaces a newer one',
      request: {
        params: z.object({ attempt: Id, question: z.coerce.number().int().min(1).max(100) }),
        body: body(
          z.object({ text: z.string().max(2000), revision: z.int().min(1).max(1_000_000) }),
        ),
      },
      responses: {
        200: answer(
          z.object({ isLatest: z.boolean() }),
          'Saved, or ignored because a newer one is there',
        ),
        404: problem('No such attempt or question'),
        409: problem('The exam is over for this student'),
      },
    }),
    async (c) => {
      const { attempt, question } = c.req.valid('param');
      const { text, revision } = c.req.valid('json');
      const result = await exams.save(attempt, question, text, revision);
      if (result === 'unknown') return c.json({ title: 'Not found.' }, 404);
      if (result === 'closed') return c.json({ title: 'The exam is already handed in.' }, 409);
      return c.json({ isLatest: result === 'saved' }, 200);
    },
  );

  app.openapi(
    createRoute({
      method: 'post',
      path: '/api/attempts/{attempt}/submission',
      summary: 'Hands in the exam, once',
      request: { params: z.object({ attempt: Id }) },
      responses: {
        200: answer(z.object({ submittedAt: z.string() }), 'The first time it was handed in'),
        404: problem('No such attempt'),
      },
    }),
    async (c) => {
      const submittedAt = await exams.handIn(c.req.valid('param').attempt);
      return submittedAt ? c.json({ submittedAt }, 200) : c.json({ title: 'Not found.' }, 404);
    },
  );

  app.openapi(
    createRoute({
      method: 'post',
      path: '/api/exams/{exam}/reviews',
      summary: 'Reads the new answers and opens a case for each pair that says the same',
      request: { params: z.object({ exam: Id }), headers: Teacher },
      responses: {
        200: answer(z.object({ opened: z.int() }), 'How many cases were opened'),
        403: problem('Not a teacher'),
      },
    }),
    async (c) =>
      c.json(
        { opened: await exams.review(c.req.valid('param').exam, readMeaning, minimumLikeness) },
        200,
      ),
  );

  app.openapi(
    createRoute({
      method: 'get',
      path: '/api/exams/{exam}/cases',
      summary: 'Lists the cases, open ones first',
      request: { params: z.object({ exam: Id }), headers: Teacher },
      responses: { 200: answer(z.array(CaseBody), 'The cases'), 403: problem('Not a teacher') },
    }),
    async (c) =>
      c.json((await exams.cases(c.req.valid('param').exam)) as z.infer<typeof CaseBody>[], 200),
  );

  app.openapi(
    createRoute({
      method: 'put',
      path: '/api/cases/{case}/decision',
      summary: 'A person decides. The AI never does',
      request: {
        params: z.object({ case: Id }),
        headers: Teacher,
        body: body(z.object({ decision: z.enum(['copied', 'fine']) })),
      },
      responses: {
        200: answer(z.object({ decision: z.enum(['copied', 'fine']) }), 'Decided'),
        403: problem('Not a teacher'),
        409: problem('Someone already decided, or the case does not exist'),
      },
    }),
    async (c) => {
      const { decision } = c.req.valid('json');
      const teacher = c.req.valid('header')['x-demo-teacher'];
      return (await exams.decide(c.req.valid('param').case, decision, teacher))
        ? c.json({ decision }, 200)
        : c.json({ title: 'Someone already decided.' }, 409);
    },
  );

  app.doc31('/openapi.json', { openapi: '3.1.0', info: { title: 'Exams', version: '1.0' } });
  return app;
}

function fail(error: Error, c: Context) {
  // Broken JSON arrives as an error with its own status. Anything else is ours.
  if ('status' in error && error.status === 400)
    return c.json({ title: 'The request is not valid.' }, 400);
  console.error(error);
  return c.json({ title: 'Something went wrong. Your saved answers are safe.' }, 500);
}
