import type { Database } from './ports.ts';

export const SAMPLE_EXAM = '0b7ac5f0-5d0e-4d7e-9d1c-8f0f1f2a3b4c';

export const SAMPLE_QUESTIONS = [
  'Why is the sky blue?',
  'What is the difference between a process and a thread?',
  'Why do we have leap years?',
] as const;

/** The same exam every time. It is open for a day. */
export async function addSampleExam(db: Database): Promise<void> {
  await db.query(
    `INSERT INTO exams (id, title, closes_at) VALUES ($1, 'General knowledge', now() + interval '1 day')
     ON CONFLICT (id) DO UPDATE SET closes_at = excluded.closes_at`,
    [SAMPLE_EXAM],
  );
  await db.query(
    `INSERT INTO questions (exam_id, position, text)
     SELECT $1, position, text FROM unnest($2::text[]) WITH ORDINALITY AS q (text, position)
     ON CONFLICT DO NOTHING`,
    [SAMPLE_EXAM, SAMPLE_QUESTIONS],
  );
}
