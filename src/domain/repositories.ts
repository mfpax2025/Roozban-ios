/** Storage ports used by the use cases; `src/data/repositories.ts` implements them over SQLite. */
import type { Attachment, AttachmentOwnerType } from './model/attachment';
import type { Payment } from './model/finance';
import type { Reminder } from './model/reminder';

/** Rows with `id` 0 are inserted (the new id is returned); others are updated in place. */
export interface Table<T extends { readonly id: number }> {
  all(): Promise<T[]>;
  get(id: number): Promise<T | null>;
  save(item: T): Promise<number>;
  /** Inserts the row with its own id (undo of a delete). */
  restore(item: T): Promise<void>;
  delete(id: number): Promise<void>;
}

export type ReminderRepository = Table<Reminder>;

export interface PaymentRepository extends Table<Payment> {
  /** Ordered by due day. */
  forReminder(reminderId: number): Promise<Payment[]>;
}

export interface AttachmentRepository extends Table<Attachment> {
  /** Ordered by position. */
  forOwner(ownerType: AttachmentOwnerType, ownerId: number): Promise<Attachment[]>;
}

export interface Repositories {
  readonly reminders: ReminderRepository;
  readonly payments: PaymentRepository;
  readonly attachments: AttachmentRepository;
  /** The one transaction helper: ledger writes touching a reminder and its rows go through it. */
  transaction<T>(work: () => Promise<T>): Promise<T>;
}
