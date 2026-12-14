/** Schema 1 — TECHNICAL-iOS §6.1, same names as Android database v6. */
export const SCHEMA_V1 = `
CREATE TABLE reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  frequency TEXT NOT NULL,
  hour INTEGER NOT NULL, minute INTEGER NOT NULL,
  startEpochDay INTEGER, weekDaysMask INTEGER NOT NULL DEFAULT 0, dayOfMonth INTEGER,
  enabled INTEGER NOT NULL, nextTriggerAt INTEGER, snoozedUntil INTEGER,
  soundEnabled INTEGER NOT NULL DEFAULT 1, preNoticeEnabled INTEGER NOT NULL DEFAULT 1,
  category TEXT, amount INTEGER, bank TEXT, installmentTotal INTEGER,
  installmentsPaidBefore INTEGER NOT NULL DEFAULT 0, checkDirection TEXT, checkNumber TEXT,
  sayadId TEXT, counterparty TEXT, preNoticeSentFor INTEGER, completedAt INTEGER,
  createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL
);
CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, reminderId INTEGER NOT NULL,
  dueAt INTEGER NOT NULL, dueEpochDay INTEGER NOT NULL,
  status TEXT NOT NULL, paidAt INTEGER,
  title TEXT NOT NULL, category TEXT NOT NULL, checkDirection TEXT, amount INTEGER NOT NULL,
  installmentNumber INTEGER, installmentTotal INTEGER,
  bank TEXT, checkNumber TEXT, sayadId TEXT, counterparty TEXT, frequency TEXT,
  UNIQUE (reminderId, dueEpochDay)
);
CREATE INDEX payments_status_due ON payments(status, dueEpochDay);
CREATE TABLE attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ownerType TEXT NOT NULL, ownerId INTEGER NOT NULL,
  storage TEXT NOT NULL, location TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL,
  sizeBytes INTEGER NOT NULL, position INTEGER NOT NULL, createdAt INTEGER NOT NULL
);
CREATE INDEX attachments_owner ON attachments(ownerType, ownerId);
`;
