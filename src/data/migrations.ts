import { SCHEMA_V1 } from './schema';

export type Value = string | number | null;
export type Row = Record<string, Value>;

/** The part of expo-sqlite's SQLiteDatabase the data layer uses (tests supply an in-memory one). */
export interface Sql {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: Value[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(source: string, params: Value[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params: Value[]): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

/** Ordered list; entry i brings the database to `user_version` i + 1. */
export const MIGRATIONS: readonly string[] = [SCHEMA_V1];

/** Runs every migration past `PRAGMA user_version`, each in its own transaction. */
export async function migrate(db: Sql, migrations: readonly string[] = MIGRATIONS): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  for (let v = row?.user_version ?? 0; v < migrations.length; v++) {
    const source = migrations[v] as string;
    await db.withTransactionAsync(async () => {
      await db.execAsync(source);
      await db.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
}
