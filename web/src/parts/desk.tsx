import { useState } from 'react';
import type { Case, Decision } from '../../../server/src/exams.ts';
import { SAMPLE_EXAM } from '../../../server/src/sample-exam.ts';
import type { AiState } from '../app.tsx';
import { CLASS, percent } from '../samples.ts';
import { request } from '../system.ts';

const TEACHER = 'Rosa';
const EXAM = `/api/exams/${SAMPLE_EXAM}`;

interface Props {
  readonly ai: AiState;
  readonly onTurnOn: () => void;
}

const listCases = async () =>
  (await request<Case[]>('GET', `${EXAM}/cases`, undefined, TEACHER)).body;

/** Eight students hand in their exams through the real API, and the AI reads them. */
async function reviewClass(): Promise<Case[]> {
  await Promise.all(
    CLASS.map(async ({ student, answers }) => {
      const { body } = await request<{ id: string }>('POST', `${EXAM}/attempts`, { student });
      await Promise.all(
        answers.map((text, index) =>
          request('PUT', `/api/attempts/${body.id}/answers/${index + 1}`, { text, revision: 1 }),
        ),
      );
      await request('POST', `/api/attempts/${body.id}/submission`);
    }),
  );
  await request('POST', `${EXAM}/reviews`, undefined, TEACHER);
  return listCases();
}

export function Desk({ ai, onTurnOn }: Props) {
  const [cases, setCases] = useState<readonly Case[] | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const open = cases?.filter(({ decision }) => decision === null) ?? [];
  const [current] = open;

  async function run(work: () => Promise<Case[]>) {
    setState('busy');
    try {
      setCases(await work());
      setState('idle');
    } catch {
      setState('failed');
    }
  }

  const decide = (id: string, decision: Decision) =>
    run(async () => {
      await request('PUT', `/api/cases/${id}/decision`, { decision }, TEACHER);
      return listCases();
    });

  return (
    <section aria-labelledby="desk">
      <h2 id="desk">Now you are the teacher.</h2>
      <p className="lead">
        Eight students, 24 answers, 84 pairs to compare. The AI brings you only the ones that say
        the same.
      </p>
      {cases === null && (
        <button
          type="button"
          className="primary"
          disabled={state === 'busy' || ai === 'loading'}
          onClick={ai === 'on' ? () => run(reviewClass) : onTurnOn}
        >
          <span key={`${ai}${state}`}>
            {ai === 'loading'
              ? 'Turning on the AI...'
              : ai !== 'on'
                ? 'Turn on the AI first'
                : state === 'busy'
                  ? 'Reading...'
                  : 'Read the exams'}
          </span>
        </button>
      )}
      <div aria-live="polite">
        {state === 'failed' && <p className="verdict bad">It did not work. Try again.</p>}
        {current && (
          <div key={current.id} className="case">
            <p>
              <strong>{open.length === 1 ? 'Last one' : `${open.length} to decide`}.</strong>{' '}
              Question {current.question}, {percent(current.likeness)} the same meaning.
            </p>
            <div className="papers">
              {[current.first, current.second].map(({ student, text }) => (
                <article key={student} className="paper">
                  <h3>{student}</h3>
                  <p className="writing">{text}</p>
                </article>
              ))}
            </div>
            <div className="actions">
              <button
                type="button"
                disabled={state === 'busy'}
                onClick={() => decide(current.id, 'copied')}
              >
                They copied
              </button>
              <button
                type="button"
                disabled={state === 'busy'}
                onClick={() => decide(current.id, 'fine')}
              >
                They are fine
              </button>
            </div>
          </div>
        )}
        {cases !== null && !current && (
          <p className="verdict">
            Done. You decided {cases.length} cases instead of reading 84 pairs. Your name stays next
            to each decision.
          </p>
        )}
      </div>
    </section>
  );
}
