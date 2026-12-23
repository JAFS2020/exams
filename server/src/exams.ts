import type { Database, ReadMeaning } from './ports.ts';

/** Enough to keep the memory low when hundreds of answers wait. */
const READ_AT_ONCE = 32;

export type Decision = 'copied' | 'fine';

export interface Attempt {
  readonly id: string;
  readonly student: string;
  readonly submittedAt: string | null;
  readonly answers: readonly { question: number; text: string; revision: number }[];
}

export interface Case {
  readonly id: string;
  readonly question: number;
  readonly likeness: number;
  readonly first: { readonly student: string; readonly text: string };
  readonly second: { readonly student: string; readonly text: string };
  readonly decision: Decision | null;
  readonly decidedBy: string | null;
}

export type SaveResult = 'saved' | 'older' | 'closed' | 'unknown';

const ATTEMPT = `
  SELECT a.id, a.student, a.submitted_at::text AS "submittedAt",
    coalesce(
      (SELECT json_agg(json_build_object('question', question, 'text', text, 'revision', revision) ORDER BY question)
       FROM answers WHERE attempt_id = a.id),
      '[]') AS answers
  FROM attempts AS a`;

/** Every rule lives in one SQL statement, so two requests at the same time cannot break it. */
export class Exams {
  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  async questions(exam: string): Promise<{ position: number; text: string }[]> {
    return this.#db.query(
      'SELECT position, text FROM questions WHERE exam_id = $1 ORDER BY position',
      [exam],
    );
  }

  /** Starting again returns the same attempt with everything that was saved. */
  async start(exam: string, student: string): Promise<Attempt | null> {
    await this.#db.query(
      `INSERT INTO attempts (exam_id, student)
       SELECT id, $2 FROM exams WHERE id = $1 AND closes_at > now()
       ON CONFLICT (exam_id, student) DO NOTHING`,
      [exam, student],
    );
    const [attempt] = await this.#db.query<Attempt>(
      `${ATTEMPT} WHERE a.exam_id = $1 AND a.student = $2`,
      [exam, student],
    );
    return attempt ?? null;
  }

  async save(
    attempt: string,
    question: number,
    text: string,
    revision: number,
  ): Promise<SaveResult> {
    const [saved] = await this.#db.query(
      `INSERT INTO answers AS known (attempt_id, exam_id, question, text, revision)
       SELECT a.id, a.exam_id, q.position, $3, $4
       FROM attempts AS a
       JOIN exams AS e ON e.id = a.exam_id AND e.closes_at > now()
       JOIN questions AS q ON q.exam_id = a.exam_id AND q.position = $2
       WHERE a.id = $1 AND a.submitted_at IS NULL
       ON CONFLICT (attempt_id, question) DO UPDATE
         SET text = excluded.text, revision = excluded.revision, meaning = NULL
         WHERE known.revision < excluded.revision
       RETURNING revision`,
      [attempt, question, text, revision],
    );
    if (saved) return 'saved';

    // Nothing changed. This only explains why.
    const [why] = await this.#db.query<{ isOpen: boolean; hasQuestion: boolean }>(
      `SELECT a.submitted_at IS NULL AND e.closes_at > now() AS "isOpen",
         EXISTS (SELECT 1 FROM questions WHERE exam_id = a.exam_id AND position = $2) AS "hasQuestion"
       FROM attempts AS a JOIN exams AS e ON e.id = a.exam_id WHERE a.id = $1`,
      [attempt, question],
    );
    if (!why?.hasQuestion) return 'unknown';
    return why.isOpen ? 'older' : 'closed';
  }

  /** Handing in twice keeps the first time. */
  async handIn(attempt: string): Promise<string | null> {
    const [done] = await this.#db.query<{ submittedAt: string }>(
      `UPDATE attempts SET submitted_at = coalesce(submitted_at, now()) WHERE id = $1
       RETURNING submitted_at::text AS "submittedAt"`,
      [attempt],
    );
    return done?.submittedAt ?? null;
  }

  /**
   * Reads the new answers and opens a case for each pair that says the same. PostgreSQL
   * compares the meanings, so the answers never leave the database for that.
   */
  async review(exam: string, readMeaning: ReadMeaning, minimum: number): Promise<number> {
    for (;;) {
      const batch = await this.#db.query<{
        attempt: string;
        question: number;
        text: string;
        revision: number;
      }>(
        `SELECT n.attempt_id AS attempt, n.question, n.text, n.revision
         FROM answers AS n JOIN attempts AS a ON a.id = n.attempt_id
         WHERE n.exam_id = $1 AND n.meaning IS NULL AND n.text <> '' AND a.submitted_at IS NOT NULL
         ORDER BY n.attempt_id, n.question LIMIT $2`,
        [exam, READ_AT_ONCE],
      );
      if (batch.length === 0) break;
      const meanings = await readMeaning(batch.map(({ text }) => text));
      await this.#db.query(
        `UPDATE answers AS n SET meaning = r.meaning::vector
         FROM unnest($1::uuid[], $2::smallint[], $3::int[], $4::text[]) AS r (attempt, question, revision, meaning)
         WHERE n.attempt_id = r.attempt AND n.question = r.question AND n.revision = r.revision`,
        [
          batch.map(({ attempt }) => attempt),
          batch.map(({ question }) => question),
          batch.map(({ revision }) => revision),
          meanings.map((meaning) => JSON.stringify(meaning)),
        ],
      );
    }

    const opened = await this.#db.query(
      `INSERT INTO cases (exam_id, question, first_attempt, second_attempt, likeness)
       SELECT x.exam_id, x.question, x.attempt_id, y.attempt_id, 1 - (x.meaning <=> y.meaning)
       FROM answers AS x
       JOIN answers AS y ON y.exam_id = x.exam_id AND y.question = x.question AND y.attempt_id > x.attempt_id
       WHERE x.exam_id = $1 AND 1 - (x.meaning <=> y.meaning) >= $2
       ON CONFLICT DO NOTHING RETURNING id`,
      [exam, minimum],
    );
    return opened.length;
  }

  async cases(exam: string): Promise<Case[]> {
    return this.#db.query<Case>(
      `SELECT c.id, c.question, c.likeness, c.decision, c.decided_by AS "decidedBy",
         json_build_object('student', a.student, 'text', x.text) AS first,
         json_build_object('student', b.student, 'text', y.text) AS second
       FROM cases AS c
       JOIN attempts AS a ON a.id = c.first_attempt
       JOIN attempts AS b ON b.id = c.second_attempt
       JOIN answers AS x ON x.attempt_id = a.id AND x.question = c.question
       JOIN answers AS y ON y.attempt_id = b.id AND y.question = c.question
       WHERE c.exam_id = $1
       ORDER BY c.decision IS NOT NULL, c.likeness DESC, c.id`,
      [exam],
    );
  }

  /** False when someone already closed it, so two teachers cannot contradict each other. */
  async decide(id: string, decision: Decision, teacher: string): Promise<boolean> {
    const closed = await this.#db.query(
      `UPDATE cases SET decision = $2, decided_by = $3, decided_at = now()
       WHERE id = $1 AND decision IS NULL RETURNING id`,
      [id, decision, teacher],
    );
    return closed.length === 1;
  }
}
