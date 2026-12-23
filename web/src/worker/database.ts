import { PGlite } from '@electric-sql/pglite';
import { vector } from '@electric-sql/pglite-pgvector';
import { type Migration, migrate } from '../../../server/src/migrate.ts';
import type { Database } from '../../../server/src/ports.ts';
import { addSampleExam } from '../../../server/src/sample-exam.ts';

/** The same files that the server runs. */
const FILES = import.meta.glob<string>('../../../server/migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const MIGRATIONS: Migration[] = Object.entries(FILES)
  .map(([path, sql]) => ({ name: path.split('/').at(-1)!, sql }))
  .sort((a, b) => a.name.localeCompare(b.name));

/** A real PostgreSQL in the memory of this tab. It disappears when the tab is closed. */
export async function openDatabase(): Promise<Database> {
  const lite = await PGlite.create({ extensions: { vector } });
  const db: Database = {
    query: async <Row>(sql: string, values: readonly unknown[] = []) =>
      (await lite.query<Row>(sql, [...values])).rows,
  };
  await migrate(db, (sql) => lite.exec(sql), MIGRATIONS);
  await addSampleExam(db);
  return db;
}
