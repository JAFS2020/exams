import { createApp } from './app.ts';

/** The contract does not need a database or a model, so none is started. */
export async function describeApi(): Promise<string> {
  const app = createApp({
    db: { query: async () => [] },
    readMeaning: async () => [],
    minimumLikeness: 1,
  });
  const contract: unknown = await (await app.request('/openapi.json')).json();
  return `${JSON.stringify(contract, null, 2)}\n`;
}
