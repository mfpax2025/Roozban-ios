import { openDatabaseAsync } from 'expo-sqlite';
import { migrate, type Sql } from './migrations';

/** Opens `roozban.db` and brings it to the current schema. Foreign keys stay off (§6.1). */
export async function openDb(): Promise<Sql> {
  const db = await openDatabaseAsync('roozban.db');
  await migrate(db);
  return db;
}
