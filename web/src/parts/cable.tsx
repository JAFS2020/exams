import { useEffect, useRef, useState } from 'react';
import type { Attempt } from '../../../server/src/exams.ts';
import { SAMPLE_EXAM } from '../../../server/src/sample-exam.ts';
import { request } from '../system.ts';

const PAUSE_MS = 400;
const STUDENT = 'You';

/** The computer of a student. Turning it off throws away everything that the page knew. */
export function Cable() {
  const [isOn, setIsOn] = useState(true);
  const [wasCut, setWasCut] = useState(false);

  return (
    <section aria-labelledby="cable">
      <h2 id="cable">Write something. Then pull the cable.</h2>
      <p className="lead">A computer that dies in the middle of an exam should not cost a grade.</p>
      <div className="screen">
        {isOn ? <Exam isReturning={wasCut} /> : <p className="dark">No power.</p>}
      </div>
      <button
        type="button"
        className="primary"
        onClick={() => {
          setIsOn(!isOn);
          setWasCut(true);
        }}
      >
        <span key={`${isOn}`}>{isOn ? 'Pull the cable' : 'Plug it in again'}</span>
      </button>
    </section>
  );
}

function Exam({ isReturning }: { readonly isReturning: boolean }) {
  const [attempt, setAttempt] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const revision = useRef(0);
  const isTouched = useRef(false);

  async function open() {
    if (attempt) return;
    setStatus('Opening...');
    const { body } = await request<Attempt>('POST', `/api/exams/${SAMPLE_EXAM}/attempts`, {
      student: STUDENT,
    });
    const saved = body.answers.find(({ question }) => question === 1);
    revision.current = saved?.revision ?? 0;
    // Words typed while it opened are newer than the saved ones.
    if (saved && !isTouched.current) setText(saved.text);
    setAttempt(body.id);
    setStatus(saved ? 'Welcome back. Your answer is here.' : '');
  }

  // After a cut, the answer returns without asking for it.
  useEffect(() => {
    if (isReturning) void open();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only when the computer turns on.
  }, []);

  useEffect(() => {
    if (!attempt || !isTouched.current) return;
    const timer = setTimeout(async () => {
      const current = ++revision.current;
      const { status: code } = await request('PUT', `/api/attempts/${attempt}/answers/1`, {
        text,
        revision: current,
      });
      if (current === revision.current)
        setStatus(code === 200 ? 'Saved.' : 'Not saved. Trying again when you write.');
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [attempt, text]);

  return (
    <div className="paper">
      <label htmlFor="exam">Why is the sky blue?</label>
      <textarea
        id="exam"
        className="writing"
        rows={4}
        maxLength={2000}
        value={text}
        placeholder="Write here"
        onFocus={open}
        onChange={(event) => {
          isTouched.current = true;
          setText(event.target.value);
          setStatus('Saving...');
        }}
      />
      <p role="status">
        <span key={status}>{status}</span>
      </p>
    </div>
  );
}
