import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { type Migration, migrate } from './migrate.ts';
import type { Database } from './ports.ts';

const FOLDER = new URL('../migrations/', import.meta.url);

export async function readMigrations(): Promise<Migration[]> {
  const names = (await readdir(FOLDER)).filter((name) => name.endsWith('.sql')).sort();
  return Promise.all(
    names.map(async (name) => ({ name, sql: await readFile(new URL(name, FOLDER), 'utf8') })),
  );
}

export async function connect(connectionString: string) {
  const pool = new pg.Pool({ connectionString, max: 10, statement_timeout: 10_000 });
  const db: Database = {
    query: async <Row>(sql: string, values: readonly unknown[] = []) =>
      (await pool.query(sql, [...values])).rows as Row[],
  };
  await migrate(db, (sql) => pool.query(sql), await readMigrations());
  return { db, close: () => pool.end() };
}
