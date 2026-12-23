/** The server uses node-postgres and the browser uses PGlite. The queries are the same. */
export interface Database {
  query<Row>(sql: string, values?: readonly unknown[]): Promise<Row[]>;
}

/** Turns each text into the numbers that say what it means. */
export type ReadMeaning = (texts: readonly string[]) => Promise<readonly (readonly number[])[]>;
