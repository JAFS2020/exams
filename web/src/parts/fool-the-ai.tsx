import { useEffect, useRef, useState } from 'react';
import { sharedWords } from '../../../ai/src/similarity.ts';
import type { AiState } from '../app.tsx';
import { ELENA, HONEST, percent, results, REWORDED } from '../samples.ts';
import { compare } from '../system.ts';
import { TurnOn } from './turn-on.tsx';

/** Waits for a pause in the typing, so the AI does not read every letter. */
const PAUSE_MS = 350;
const ENOUGH_WORDS = 5;

interface Props {
  readonly ai: AiState;
  readonly loaded: number;
  readonly onTurnOn: () => void;
}

export function FoolTheAi({ ai, loaded, onTurnOn }: Props) {
  const [text, setText] = useState(REWORDED);
  const [meaning, setMeaning] = useState<number | null>(null);
  const [honest, setHonest] = useState(0);
  const latest = useRef(0);
  const isLong = text.trim().split(/\s+/).length >= ENOUGH_WORDS;

  useEffect(() => {
    if (ai !== 'on') return;
    const turn = ++latest.current;
    const timer = setTimeout(async () => {
      const likeness = isLong ? await compare(ELENA.answer, text).catch(() => null) : null;
      // An answer about an older text is not shown.
      if (turn === latest.current) setMeaning(likeness);
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [ai, text, isLong]);

  const isCaught = meaning !== null && meaning >= results.meaning.minimum;

  return (
    <section aria-label="Fool the AI" className="fool">
      <div className="papers">
        <article className="paper">
          <h2>Elena wrote</h2>
          <p className="question">{ELENA.question}</p>
          <p className="writing">{ELENA.answer}</p>
        </article>
        <div className={`paper ${isCaught ? 'is-caught' : ''}`}>
          <label htmlFor="copy">You write</label>
          <p className="question">{ELENA.question}</p>
          <textarea
            id="copy"
            className="writing"
            maxLength={400}
            rows={6}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          {isCaught && (
            <span aria-hidden className="mark">
              <svg viewBox="0 0 120 70">
                <path d="M24 20C52 2 104 6 110 32c5 26-48 36-78 30C4 56 0 30 30 16" />
              </svg>
              {percent(meaning)}
            </span>
          )}
        </div>
      </div>
      <div className="actions">
        <button type="button" onClick={() => setText(REWORDED)}>
          Copy with other words
        </button>
        <button
          type="button"
          onClick={() => {
            setText(HONEST[honest]!);
            setHonest((honest + 1) % HONEST.length);
          }}
        >
          Write an honest one
        </button>
      </div>
      <TurnOn ai={ai} loaded={loaded} onTurnOn={onTurnOn} />
      <div className="results">
        <Gauge
          name="Same words"
          note="What a simple checker sees"
          share={sharedWords(ELENA.answer, text)}
          limit={results.words.minimum}
        />
        <Gauge
          name="Same meaning"
          note="What the AI understands"
          share={meaning}
          limit={results.meaning.minimum}
        />
      </div>
      {ai === 'on' && (
        <p role="status" className={`verdict ${isCaught ? 'bad' : ''}`}>
          <span key={`${meaning}`}>
            {meaning === null && 'Write a little more.'}
            {meaning !== null && isCaught && 'Caught. A teacher should look at these two.'}
            {meaning !== null && !isCaught && 'It passes. It does not say the same as Elena.'}
          </span>
        </p>
      )}
      <p className="honesty">
        How good is it? With questions that it had never seen, it found {results.meaning.found} of{' '}
        {results.meaning.copies} copies and accused {results.meaning.falseAlarms} of{' '}
        {results.meaning.honestPairs} honest pairs. Counting words found {results.words.found}. It
        is a small test, and a mistake can hurt a student. That is why the AI only asks, and a
        person decides.
      </p>
    </section>
  );
}

interface GaugeProps {
  readonly name: string;
  readonly note: string;
  readonly share: number | null;
  readonly limit: number;
}

function Gauge({ name, note, share, limit }: GaugeProps) {
  const value = Math.max(0, share ?? 0);
  return (
    <div className="gauge">
      <p>
        <strong>{name}</strong>
        <span translate="no" className="number">
          {share === null ? '?' : percent(share)}
        </span>
      </p>
      <svg aria-hidden viewBox="0 0 100 10" preserveAspectRatio="none">
        <rect width={value * 100} height={10} className={value >= limit ? 'over' : ''} />
        <line x1={limit * 100} x2={limit * 100} y1={0} y2={10} />
      </svg>
      <p>
        {note}. It warns at {percent(limit)}.
      </p>
    </div>
  );
}
