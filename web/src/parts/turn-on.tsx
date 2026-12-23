import type { AiState } from '../app.tsx';

interface Props {
  readonly ai: AiState;
  readonly loaded: number;
  readonly onTurnOn: () => void;
}

export function TurnOn({ ai, loaded, onTurnOn }: Props) {
  if (ai === 'on') return null;
  return (
    <div className="turn-on">
      <button type="button" className="primary" disabled={ai === 'loading'} onClick={onTurnOn}>
        <span key={ai}>
          {ai === 'loading'
            ? 'Turning on the AI...'
            : ai === 'failed'
              ? 'Try again'
              : 'Turn on the AI'}
        </span>
      </button>
      {ai === 'loading' ? (
        <progress max={100} value={loaded} aria-label="Download of the AI" />
      ) : (
        <p key={ai}>
          {ai === 'failed'
            ? 'The model did not arrive. Check the connection.'
            : 'It downloads once, about 27 MB. It is free and it stays in your browser.'}
        </p>
      )}
    </div>
  );
}
