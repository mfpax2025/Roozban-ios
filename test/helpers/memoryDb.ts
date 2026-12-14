/** An in-memory `Sql` over Node's built-in SQLite, so repository tests run the real SQL. */
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { Sql, Value } from '../../src/data/migrations';

export function memoryDb(): Sql & { raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:');
  const args = (params: Value[]) => params as SQLInputValue[];
  return {
    raw,
    execAsync: async (source) => {
      raw.exec(source);
    },
    runAsync: async (source, params) => {
      const r = raw.prepare(source).run(...args(params));
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    getAllAsync: async <T>(source: string, params: Value[]) =>
      raw.prepare(source).all(...args(params)).map((row) => ({ ...row }) as T),
    getFirstAsync: async <T>(source: string, params: Value[]) => {
      const row = raw.prepare(source).get(...args(params));
      return row ? ({ ...row } as T) : null;
    },
    withTransactionAsync: async (task) => {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
