/** Row ↔ domain. Blank text is NULL (Android v1.4 L3); enums are the Android strings; bad rows → null. */
import type { Attachment, AttachmentOwnerType, PhotoStorage } from '../domain/model/attachment';
import type { CheckDirection, FinCategory, Payment, PaymentStatus } from '../domain/model/finance';
import type { Frequency } from '../domain/model/reminder';
import type { Row, Value } from './migrations';

export const FREQUENCIES: readonly Frequency[] = ['ONCE', 'DAILY', 'WEEKLY', 'MONTHLY'];
export const CATEGORIES: readonly FinCategory[] = ['INSTALLMENT', 'CHECK', 'RENT', 'GENERAL'];
export const DIRECTIONS: readonly CheckDirection[] = ['ISSUED', 'RECEIVED'];
const STATUSES: readonly PaymentStatus[] = ['UNPAID', 'PAID'];
const OWNERS: readonly AttachmentOwnerType[] = ['REMINDER', 'PAYMENT'];
const STORAGES: readonly PhotoStorage[] = ['INTERNAL', 'GALLERY'];

export const orNull = (s: string): string | null => (s === '' ? null : s);
export const text = (v: Value | undefined): string => (typeof v === 'string' ? v : '');
export const num = (v: Value | undefined): number | null => (typeof v === 'number' ? v : null);
export const int = (v: Value | undefined): number => (typeof v === 'number' ? v : 0);
export function oneOf<T extends string>(v: Value | undefined, all: readonly T[]): T | null {
  return all.find((x) => x === v) ?? null;
}

export function paymentRow(p: Payment): Row {
  return {
    reminderId: p.reminderId, dueAt: p.dueAt, dueEpochDay: p.dueEpochDay, status: p.status,
    paidAt: p.paidAt, title: p.title, category: p.category, checkDirection: p.checkDirection,
    amount: p.amount, installmentNumber: p.installmentNumber, installmentTotal: p.installmentTotal,
    bank: orNull(p.bank), checkNumber: orNull(p.checkNumber), sayadId: orNull(p.sayadId),
    counterparty: orNull(p.counterparty), frequency: p.frequency,
  };
}

export function paymentOf(row: Row): Payment | null {
  const status = oneOf(row.status, STATUSES);
  const category = oneOf(row.category, CATEGORIES);
  if (status === null || category === null) return null;
  return {
    id: int(row.id), reminderId: int(row.reminderId), dueAt: int(row.dueAt), dueEpochDay: int(row.dueEpochDay),
    status, paidAt: num(row.paidAt), title: text(row.title), category,
    checkDirection: oneOf(row.checkDirection, DIRECTIONS), amount: int(row.amount),
    installmentNumber: num(row.installmentNumber), installmentTotal: num(row.installmentTotal),
    bank: text(row.bank), checkNumber: text(row.checkNumber), sayadId: text(row.sayadId),
    counterparty: text(row.counterparty), frequency: oneOf(row.frequency, FREQUENCIES),
  };
}

export function attachmentRow(a: Attachment): Row {
  const { id: _id, ...rest } = a;
  return rest;
}

export function attachmentOf(row: Row): Attachment | null {
  const ownerType = oneOf(row.ownerType, OWNERS);
  const storage = oneOf(row.storage, STORAGES);
  if (ownerType === null || storage === null) return null;
  return {
    id: int(row.id), ownerType, ownerId: int(row.ownerId), storage, location: text(row.location),
    width: int(row.width), height: int(row.height), sizeBytes: int(row.sizeBytes),
    position: int(row.position), createdAt: int(row.createdAt),
  };
}
