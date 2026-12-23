import type { Database } from './ports.ts';

export interface Migration {
  readonly name: string;
  readonly sql: string;
}

/** Runs each file once, in order. `run` accepts several statements, unlike a normal query. */
export async function migrate(
  db: Database,
  run: (sql: string) => Promise<unknown>,
  migrations: readonly Migration[],
): Promise<void> {
  await run(
    'CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, ran_at timestamptz DEFAULT now())',
  );
  const done = new Set(
    (await db.query<{ name: string }>('SELECT name FROM migrations')).map(({ name }) => name),
  );
  for (const { name, sql } of migrations) {
    if (done.has(name)) continue;
    const record = `INSERT INTO migrations (name) VALUES ('${name.replaceAll("'", "''")}');`;
    await run(`BEGIN; ${sql} ${record} COMMIT;`);
  }
}
