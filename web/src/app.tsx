import { useState } from 'react';
import { Bell } from './parts/bell.tsx';
import { Cable } from './parts/cable.tsx';
import { Desk } from './parts/desk.tsx';
import { FoolTheAi } from './parts/fool-the-ai.tsx';
import { turnOnAi } from './system.ts';

const CODE = 'https://github.com/JAFS2020/exams';

export type AiState = 'off' | 'loading' | 'on' | 'failed';

export function App() {
  const [ai, setAi] = useState<AiState>('off');
  const [loaded, setLoaded] = useState(0);

  async function turnOn() {
    setAi('loading');
    try {
      await turnOnAi(setLoaded);
      setAi('on');
    } catch {
      setAi('failed');
    }
  }

  return (
    <>
      <main className="page">
        <h1>Copy the answer. Change the words.</h1>
        <p className="lead">The AI will still notice. Try to fool it.</p>
        <FoolTheAi ai={ai} loaded={loaded} onTurnOn={turnOn} />
        <Desk ai={ai} onTurnOn={turnOn} />
        <Bell />
        <Cable />
      </main>
      <footer>
        <div className="page">
          <p>
            Real: the AI model, PostgreSQL and the server code. They run inside this tab, so no text
            leaves your device. Sample: the students and their answers.
          </p>
          <p className="links">
            <a href={CODE}>Read the code</a>
            <a href={`${CODE}/tree/main/docs`}>Documentation</a>
            <a href="https://jafs2020.github.io">Portfolio of Jose Fretel</a>
          </p>
        </div>
      </footer>
    </>
  );
}
