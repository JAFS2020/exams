import { PGlite } from '@electric-sql/pglite';
import { vector } from '@electric-sql/pglite-pgvector';
import { migrate } from '../src/migrate.ts';
import { connect, readMigrations } from '../src/node-database.ts';
import type { Database } from '../src/ports.ts';

export interface TestDatabase {
  readonly db: Database;
  readonly close: () => Promise<unknown>;
}

/** The PostgreSQL that runs in the browser of the visitor. */
export async function openBrowserDatabase(): Promise<TestDatabase> {
  const lite = await PGlite.create({ extensions: { vector } });
  const db: Database = {
    query: async <Row>(sql: string, values: readonly unknown[] = []) =>
      (await lite.query<Row>(sql, [...values])).rows,
  };
  await migrate(db, (sql) => lite.exec(sql), await readMigrations());
  return { db, close: () => lite.close() };
}

/** A PostgreSQL server. Each run starts from an empty one. */
export async function openServerDatabase(url: string): Promise<TestDatabase> {
  const first = await connect(url);
  await first.db.query('TRUNCATE cases, answers, attempts, questions, exams');
  return first;
}
