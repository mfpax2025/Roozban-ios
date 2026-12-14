/** SQLite implementations of the domain repository ports (TECHNICAL-iOS §6.1). */
import type { Repositories, Table } from '../domain/repositories';
import * as map from './mappers';
import { reminderOf, reminderRow } from './reminderMapper';
import type { Row, Sql, Value } from './migrations';

type Mapper<T> = { toRow(item: T): Row; of(row: Row): T | null };

function table<T extends { readonly id: number }>(db: Sql, name: string, m: Mapper<T>, order: string) {
  const select = async (where: string, params: Value[]): Promise<T[]> => {
    const rows = await db.getAllAsync<Row>(`SELECT * FROM ${name} ${where} ORDER BY ${order}`, params);
    return rows.map(m.of).filter((x): x is T => x !== null);
  };
  const base: Table<T> = {
    all: () => select('', []),
    get: async (id) => (await select('WHERE id = ?', [id]))[0] ?? null,
    async save(item) {
      const row = m.toRow(item);
      const cols = Object.keys(row);
      const values = Object.values(row);
      if (item.id === 0) {
        const marks = cols.map(() => '?').join(', ');
        const sql = `INSERT INTO ${name} (${cols.join(', ')}) VALUES (${marks})`;
        return (await db.runAsync(sql, values)).lastInsertRowId;
      }
      const sets = cols.map((c) => `${c} = ?`).join(', ');
      await db.runAsync(`UPDATE ${name} SET ${sets} WHERE id = ?`, [...values, item.id]);
      return item.id;
    },
    async restore(item) {
      const row: Row = { id: item.id, ...m.toRow(item) };
      const marks = Object.keys(row).map(() => '?').join(', ');
      await db.runAsync(`INSERT INTO ${name} (${Object.keys(row).join(', ')}) VALUES (${marks})`, Object.values(row));
    },
    async delete(id) {
      await db.runAsync(`DELETE FROM ${name} WHERE id = ?`, [id]);
    },
  };
  return { base, select };
}

export function createRepositories(db: Sql): Repositories {
  const reminders = table(db, 'reminders', { toRow: reminderRow, of: reminderOf }, 'id');
  const payments = table(db, 'payments', { toRow: map.paymentRow, of: map.paymentOf }, 'dueEpochDay, id');
  const photos = table(db, 'attachments', { toRow: map.attachmentRow, of: map.attachmentOf }, 'position, id');
  return {
    reminders: reminders.base,
    payments: { ...payments.base, forReminder: (id) => payments.select('WHERE reminderId = ?', [id]) },
    attachments: {
      ...photos.base,
      forOwner: (type, id) => photos.select('WHERE ownerType = ? AND ownerId = ?', [type, id]),
    },
    async transaction<T>(work: () => Promise<T>): Promise<T> {
      let result: T | undefined;
      await db.withTransactionAsync(async () => {
        result = await work();
      });
      return result as T;
    },
  };
}
