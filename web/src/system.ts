import type { FromWorker, HttpAnswer, Question } from './worker/messages.ts';

type Pending = { resolve: (answer: never) => void; reject: (error: Error) => void };

const pending = new Map<number, Pending>();
let worker: Worker | undefined;
let lastId = 0;
let onLoaded: (percent: number) => void = () => {};

/** Heavy work happens in another thread, so the page never freezes. */
function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./worker/worker.ts', import.meta.url), { type: 'module' });
  worker.addEventListener('message', ({ data }: MessageEvent<FromWorker>) => {
    if ('loaded' in data) {
      onLoaded(data.loaded);
      return;
    }
    const waiting = pending.get(data.id);
    pending.delete(data.id);
    if ('error' in data) waiting?.reject(new Error(data.error));
    else waiting?.resolve(data.answer as never);
  });
  worker.addEventListener('error', () => {
    for (const { reject } of pending.values()) reject(new Error('The worker stopped.'));
    pending.clear();
    worker = undefined;
  });
  return worker;
}

function ask<Answer>(question: Question): Promise<Answer> {
  return new Promise<Answer>((resolve, reject) => {
    const id = ++lastId;
    pending.set(id, { resolve: resolve as Pending['resolve'], reject });
    getWorker().postMessage({ id, question });
  });
}

export async function turnOnAi(onProgress: (percent: number) => void): Promise<void> {
  onLoaded = onProgress;
  await ask({ kind: 'warm-up' });
}

export const compare = (a: string, b: string) => ask<number>({ kind: 'compare', texts: [a, b] });

export const clearCrowd = () => ask<null>({ kind: 'clear-crowd' });

export async function request<Body>(
  method: string,
  path: string,
  body?: unknown,
  teacher?: string,
): Promise<{ status: number; body: Body }> {
  const answer = await ask<HttpAnswer>({
    kind: 'http',
    method,
    path,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    ...(teacher === undefined ? {} : { teacher }),
  });
  return answer as { status: number; body: Body };
}
