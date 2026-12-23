import { fileURLToPath } from 'node:url';
import { env, pipeline } from '@huggingface/transformers';

// The model lives in this repository. Nothing is downloaded and no text leaves the server.
env.allowRemoteModels = false;
env.localModelPath = fileURLToPath(new URL('../../web/public/', import.meta.url));

export async function loadModel() {
  const extract = await pipeline('feature-extraction', 'model', { dtype: 'q8' });
  return async (texts: readonly string[]): Promise<number[][]> => {
    const meanings = await extract([...texts], { pooling: 'mean', normalize: true });
    return meanings.tolist() as number[][];
  };
}
