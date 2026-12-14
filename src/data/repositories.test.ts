/**
 * @jest-environment node
 */
import { payment, reminder } from '../../test/helpers/builders';
import { memoryDb } from '../../test/helpers/memoryDb';
import type { Attachment } from '../domain/model/attachment';
import { migrate } from './migrations';
import { createRepositories } from './repositories';

async function setup() {
  const db = memoryDb();
  await migrate(db);
  return { db, repos: createRepositories(db) };
}

const columns = (db: ReturnType<typeof memoryDb>, table: string) =>
  (db.raw.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);

const photo = (over: Partial<Attachment>): Attachment => ({
  id: 0, ownerType: 'REMINDER', ownerId: 1, storage: 'INTERNAL', location: 'a.jpg', width: 1,
  height: 1, sizeBytes: 1, position: 0, createdAt: 1, ...over,
});

describe('schema and migrations', () => {
  it('creates schema 1 with the Android v6 column names', async () => {
    const { db } = await setup();
    expect(db.raw.prepare('PRAGMA user_version').get()).toEqual({ user_version: 1 });
    expect(columns(db, 'reminders')).toEqual([
      'id', 'title', 'description', 'frequency', 'hour', 'minute', 'startEpochDay', 'weekDaysMask',
      'dayOfMonth', 'enabled', 'nextTriggerAt', 'snoozedUntil', 'soundEnabled', 'preNoticeEnabled',
      'category', 'amount', 'bank', 'installmentTotal', 'installmentsPaidBefore', 'checkDirection',
      'checkNumber', 'sayadId', 'counterparty', 'preNoticeSentFor', 'completedAt', 'createdAt', 'updatedAt',
    ]);
    expect(columns(db, 'payments')).toEqual([
      'id', 'reminderId', 'dueAt', 'dueEpochDay', 'status', 'paidAt', 'title', 'category', 'checkDirection',
      'amount', 'installmentNumber', 'installmentTotal', 'bank', 'checkNumber', 'sayadId', 'counterparty', 'frequency',
    ]);
    expect(columns(db, 'attachments')).toEqual([
      'id', 'ownerType', 'ownerId', 'storage', 'location', 'width', 'height', 'sizeBytes', 'position', 'createdAt',
    ]);
    const indexes = db.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL").all();
    expect(indexes.map((i) => i.name).sort()).toEqual(['attachments_owner', 'payments_status_due']);
  });

  it('runs only the migrations past user_version, and is idempotent', async () => {
    const { db } = await setup();
    await migrate(db);
    await migrate(db, ['', 'CREATE TABLE extra (x INTEGER)']);
    expect(db.raw.prepare('PRAGMA user_version').get()).toEqual({ user_version: 2 });
    expect(columns(db, 'extra')).toEqual(['x']);
  });

  it('rolls a failing migration back and keeps the old version', async () => {
    const { db } = await setup();
    await expect(migrate(db, ['', 'CREATE TABLE t (x); BOGUS'])).rejects.toThrow();
    expect(db.raw.prepare('PRAGMA user_version').get()).toEqual({ user_version: 1 });
    expect(columns(db, 't')).toEqual([]);
  });
});

describe('repositories', () => {
  it('inserts with id 0, reads, updates and deletes payments', async () => {
    const { repos } = await setup();
    const id = await repos.payments.save(payment({ id: 0 }));
    expect(id).toBe(1);
    expect(await repos.payments.get(id)).toEqual(payment({ id }));
    await repos.payments.save(payment({ id, status: 'PAID', paidAt: 5 }));
    expect(await repos.payments.all()).toEqual([payment({ id, status: 'PAID', paidAt: 5 })]);
    await repos.payments.delete(id);
    expect(await repos.payments.get(id)).toBeNull();
  });

  it('lists the payments of one reminder by due day', async () => {
    const { repos } = await setup();
    await repos.payments.save(payment({ id: 0, reminderId: 1, dueEpochDay: 20_402 }));
    await repos.payments.save(payment({ id: 0, reminderId: 1, dueEpochDay: 20_401, status: 'PAID', paidAt: 3 }));
    await repos.payments.save(payment({ id: 0, reminderId: 99 }));
    const rows = await repos.payments.forReminder(1);
    expect(rows.map((p) => [p.id, p.dueEpochDay])).toEqual([[2, 20_401], [1, 20_402]]);
    expect(await repos.payments.all()).toHaveLength(3);
  });

  it('enforces one payment per reminder and due day', async () => {
    const { repos } = await setup();
    await repos.payments.save(payment({ id: 0 }));
    await expect(repos.payments.save(payment({ id: 0 }))).rejects.toThrow(/UNIQUE/);
  });

  it('lists attachments per owner by position and deletes them', async () => {
    const { repos } = await setup();
    await repos.attachments.save(photo({ position: 1, location: 'b.jpg' }));
    const first = await repos.attachments.save(photo({ position: 0, location: 'a.jpg' }));
    await repos.attachments.save(photo({ ownerType: 'PAYMENT' }));
    const own = await repos.attachments.forOwner('REMINDER', 1);
    expect(own.map((a) => a.location)).toEqual(['a.jpg', 'b.jpg']);
    await repos.attachments.delete(first);
    expect(await repos.attachments.all()).toHaveLength(2);
  });

  it('commits a transaction and returns its value', async () => {
    const { repos } = await setup();
    const id = await repos.transaction(async () => {
      const pid = await repos.payments.save(payment({ id: 0 }));
      await repos.attachments.save(photo({ ownerType: 'PAYMENT', ownerId: pid }));
      return pid;
    });
    expect(id).toBe(1);
    expect(await repos.attachments.forOwner('PAYMENT', id)).toHaveLength(1);
  });

  it('rolls back every write of a failing transaction', async () => {
    const { repos } = await setup();
    await expect(
      repos.transaction(async () => {
        await repos.attachments.save(photo({}));
        await repos.payments.save(payment({ id: 0 }));
        await repos.payments.save(payment({ id: 0 }));
      }),
    ).rejects.toThrow();
    expect(await repos.attachments.all()).toEqual([]);
    expect(await repos.payments.all()).toEqual([]);
  });

  it('skips unreadable rows instead of failing the list', async () => {
    const { db, repos } = await setup();
    await repos.payments.save(payment({ id: 0 }));
    db.raw.exec("UPDATE payments SET status = 'LATE'");
    expect(await repos.payments.all()).toEqual([]);
  });
});

describe('reminders repository', () => {
  it('inserts with id 0, reads, updates and deletes reminders', async () => {
    const { repos } = await setup();
    const id = await repos.reminders.save(reminder({ id: 0 }));
    expect(id).toBe(1);
    expect(await repos.reminders.get(id)).toEqual(reminder({ id }));
    await repos.reminders.save(reminder({ id, title: 'قبض', enabled: false }));
    expect(await repos.reminders.all()).toEqual([reminder({ id, title: 'قبض', enabled: false })]);
    await repos.reminders.delete(id);
    expect(await repos.reminders.get(id)).toBeNull();
  });

  it('keeps payments when their reminder is deleted (no foreign keys)', async () => {
    const { repos } = await setup();
    const rid = await repos.reminders.save(reminder({ id: 0 }));
    await repos.payments.save(payment({ id: 0, reminderId: rid, status: 'PAID', paidAt: 3 }));
    await repos.reminders.delete(rid);
    expect(await repos.payments.forReminder(rid)).toHaveLength(1);
  });

  it('rolls back a reminder and its rows together', async () => {
    const { repos } = await setup();
    await expect(
      repos.transaction(async () => {
        const rid = await repos.reminders.save(reminder({ id: 0 }));
        await repos.payments.save(payment({ id: 0, reminderId: rid }));
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    expect(await repos.reminders.all()).toEqual([]);
    expect(await repos.payments.all()).toEqual([]);
  });

  it('skips reminder rows with an unknown frequency', async () => {
    const { db, repos } = await setup();
    await repos.reminders.save(reminder({ id: 0 }));
    db.raw.exec("UPDATE reminders SET frequency = 'YEARLY'");
    expect(await repos.reminders.all()).toEqual([]);
  });
});
