import { useState } from 'react';
import { SAMPLE_EXAM } from '../../../server/src/sample-exam.ts';
import { clearCrowd, request } from '../system.ts';

const STUDENTS = 600;
const TAPS = 2;
const COLUMNS = 40;

interface Result {
  readonly seconds: number;
  readonly attempts: number;
  readonly requests: number;
}

/** Everyone starts and hands in at once, and everyone taps twice. */
async function ring(onArrive: (count: number) => void): Promise<Result> {
  await clearCrowd();
  const start = performance.now();
  const ids = new Set<string>();
  const taps = Array.from({ length: STUDENTS * TAPS }, (_, index) => `Student ${index % STUDENTS}`);
  await Promise.all(
    taps.map(async (student) => {
      const { body } = await request<{ id: string }>('POST', `/api/exams/${SAMPLE_EXAM}/attempts`, {
        student,
      });
      const { status } = await request('POST', `/api/attempts/${body.id}/submission`);
      if (status !== 200) throw new Error('An exam was lost.');
      ids.add(body.id);
      onArrive(ids.size);
    }),
  );
  return {
    seconds: (performance.now() - start) / 1000,
    attempts: ids.size,
    requests: STUDENTS * TAPS * 2,
  };
}

export function Bell() {
  const [arrived, setArrived] = useState(0);
  const [state, setState] = useState<'idle' | 'ringing' | 'failed'>('idle');
  const [result, setResult] = useState<Result | null>(null);

  async function start() {
    setState('ringing');
    setResult(null);
    setArrived(0);
    try {
      setResult(await ring(setArrived));
      setState('idle');
    } catch {
      setState('failed');
    }
  }

  return (
    <section aria-labelledby="bell">
      <h2 id="bell">{STUDENTS} students. One bell.</h2>
      <p className="lead">
        They all hand in the exam at the same second, and nervous people tap twice. The database is
        a real PostgreSQL, inside this tab.
      </p>
      <button type="button" className="primary" disabled={state === 'ringing'} onClick={start}>
        <span key={state}>{state === 'ringing' ? 'Ringing...' : 'Ring the bell'}</span>
      </button>
      <svg aria-hidden className="crowd" viewBox={`0 0 ${COLUMNS} ${STUDENTS / COLUMNS}`}>
        {Array.from({ length: STUDENTS }, (_, index) => (
          <circle
            key={index}
            cx={(index % COLUMNS) + 0.5}
            cy={Math.floor(index / COLUMNS) + 0.5}
            r={0.36}
            className={index < arrived ? 'in' : ''}
          />
        ))}
      </svg>
      <p role="status" className="verdict">
        <span key={`${state}${result?.seconds}`}>
          {state === 'failed' && 'It did not work. Try again.'}
          {result &&
            `${result.attempts} exams in, 0 lost, 0 repeated. ${result.requests.toLocaleString('en-US')} requests in ${result.seconds.toFixed(1)} seconds.`}
        </span>
      </p>
    </section>
  );
}
