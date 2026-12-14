/**
 * @jest-environment node
 */
import { NOW_F, seedFixtureF } from '../../../test/fixtures/fixtureF';
import { useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import type { Attachment, AttachmentOwnerType } from '../model/attachment';
import { markPaid, payDueToday, undoPaid } from '../usecase/ledger';
import type { UseCaseDeps } from '../usecase/ports';
import { deleteReminder, restoreReminder } from '../usecase/reminders';
import {
  type PhotoFiles, addPositions, movePhotos, orphans, pickerLimit, removePhoto, restorePhotos,
} from './ownership';

const photo = (over: Partial<Attachment>): Attachment => ({
  id: 0, ownerType: 'REMINDER', ownerId: 1, storage: 'INTERNAL', location: 'a.jpg', width: 10, height: 10,
  sizeBytes: 100, position: 0, createdAt: 1, ...over,
});

async function setup() {
  const { d } = await makeDeps(NOW_F);
  const f = await seedFixtureF(d);
  const names = new Set<string>();
  const files: PhotoFiles = {
    list: async () => [...names],
    exists: async (n) => names.has(n),
    remove: async (n) => {
      names.delete(n);
    },
  };
  const add = async (ownerType: AttachmentOwnerType, ownerId: number, n: number) => {
    const have = (await d.repos.attachments.forOwner(ownerType, ownerId)).length;
    for (const position of addPositions(have, n)!) {
      const location = `${ownerType}-${ownerId}-${position}.jpg`;
      names.add(location);
      await d.repos.attachments.save(photo({ ownerType, ownerId, position, location }));
    }
  };
  return { d, f, names, files, add };
}

const of = (d: UseCaseDeps, t: AttachmentOwnerType, id: number) =>
  d.repos.attachments.forOwner(t, id).then((rows) => rows.map((a) => `${a.position}:${a.location}`));

describe('photo limit and picker (Android v1.6.1 §3)', () => {
  it('AT01b: owner has 7, picker returns 3 → positions 7, 8, 9; count 10', () => {
    expect(addPositions(7, 3)).toEqual([7, 8, 9]);
    expect(addPositions(7, 5)).toEqual([7, 8, 9]);
  });
  it('AT02b: owner has 10 → add rejected, add disabled', () => {
    expect(addPositions(10, 1)).toBeNull();
    expect(pickerLimit(10)).toBeNull();
  });
  it('PK01: remaining 1 → single picker; remaining 9 → multiple with max 9', () => {
    expect(pickerLimit(9)).toEqual({ multiple: false, max: 1 });
    expect(pickerLimit(1)).toEqual({ multiple: true, max: 9 });
  });
});

describe('ownership AT03–AT08 (Android v1.2 §6.6)', () => {
  it('AT03: remove one → row and file deleted, positions re-packed', async () => {
    const { d, f, names, files, add } = await setup();
    await add('REMINDER', f.r.R1, 3);
    const middle = (await d.repos.attachments.forOwner('REMINDER', f.r.R1))[1]!;
    await removePhoto(d.repos.attachments, files, middle);
    expect(await of(d, 'REMINDER', f.r.R1)).toEqual([`0:REMINDER-${f.r.R1}-0.jpg`, `1:REMINDER-${f.r.R1}-2.jpg`]);
    expect(names.has(middle.location)).toBe(false);
  });

  it('AT04/AT05: Once paid on its due day → photos move to the payment in order; undo → back', async () => {
    const { d, f, add } = await setup();
    await add('REMINDER', f.r.R5, 2);
    const before = await of(d, 'REMINDER', f.r.R5);
    const paid = (await payDueToday(d, f.r.R5))!;
    expect(await of(d, 'REMINDER', f.r.R5)).toEqual([]);
    expect(await of(d, 'PAYMENT', paid.paymentId)).toEqual(before);
    await undoPaid(d, paid);
    expect(await of(d, 'REMINDER', f.r.R5)).toEqual(before);
  });

  it('AT04/AT05: Once paid from its UNPAID row (L05) → move; undo → back', async () => {
    const { d, f, add } = await setup();
    await add('REMINDER', f.r.R4, 1);
    const paid = (await markPaid(d, f.p.P6))!;
    expect(await of(d, 'PAYMENT', f.p.P6)).toEqual([`0:REMINDER-${f.r.R4}-0.jpg`]);
    await undoPaid(d, paid);
    expect(await of(d, 'PAYMENT', f.p.P6)).toEqual([]);
    expect(await of(d, 'REMINDER', f.r.R4)).toHaveLength(1);
  });

  it('AT06: a recurring reminder keeps its photos; the payment starts with none', async () => {
    const { d, f, add } = await setup();
    await add('REMINDER', f.r.R3, 2);
    await markPaid(d, f.p.P5);
    expect(await of(d, 'REMINDER', f.r.R3)).toHaveLength(2);
    expect(await of(d, 'PAYMENT', f.p.P5)).toEqual([]);
  });

  it('AT07/AT08: delete → reminder rows go, files wait for the undo, payment photos stay; undo restores rows with files', async () => {
    const { d, f, names, files, add } = await setup();
    await add('REMINDER', f.r.R1, 2);
    await add('PAYMENT', f.p.P2, 1);
    const deleted = (await deleteReminder(d, f.r.R1))!;
    expect(deleted.photos).toHaveLength(2);
    expect(await of(d, 'REMINDER', f.r.R1)).toEqual([]);
    expect(await of(d, 'PAYMENT', f.p.P2)).toHaveLength(1);
    expect(deleted.photos.every((a) => names.has(a.location))).toBe(true);
    names.delete(deleted.photos[1]!.location); // that file is already gone (e.g. janitor at start)
    await restoreReminder(d, deleted);
    await restorePhotos(d.repos.attachments, files, deleted.photos);
    expect(await of(d, 'REMINDER', f.r.R1)).toEqual([`0:REMINDER-${f.r.R1}-0.jpg`]);
  });

  it('movePhotos keeps ids and order', async () => {
    const { d, f, add } = await setup();
    await add('REMINDER', f.r.R6, 3);
    const ids = (await d.repos.attachments.forOwner('REMINDER', f.r.R6)).map((a) => a.id);
    await movePhotos(d.repos.attachments, { type: 'REMINDER', id: f.r.R6 }, { type: 'PAYMENT', id: 99 });
    expect((await d.repos.attachments.forOwner('PAYMENT', 99)).map((a) => a.id)).toEqual(ids);
  });
});

describe('orphans AT09, OR03–OR06 (Android v1.3 §8)', () => {
  const rows = [
    photo({ id: 1, ownerType: 'REMINDER', ownerId: 1, location: 'live-r.jpg' }),
    photo({ id: 2, ownerType: 'PAYMENT', ownerId: 5, location: 'live-p.jpg', storage: 'GALLERY' }),
    photo({ id: 3, ownerType: 'REMINDER', ownerId: 2, location: 'gone-r.jpg' }),
    photo({ id: 4, ownerType: 'PAYMENT', ownerId: 6, location: 'gone-p.jpg' }),
    photo({ id: 5, ownerType: 'PAYMENT', ownerId: 7, location: 'gone-g.jpg', storage: 'GALLERY' }),
  ];
  const files = ['live-r.jpg', 'live-p.jpg', 'gone-r.jpg', 'gone-p.jpg', 'gone-g.jpg', 'stray.jpg'];
  const o = orphans(rows, new Set([1]), new Set([5]), files);

  it('OR03/OR04: rows whose REMINDER or PAYMENT owner is missing, with their files', () => {
    expect(o.rows.map((a) => a.id)).toEqual([3, 4, 5]);
    expect(o.files).toEqual(expect.arrayContaining(['gone-r.jpg', 'gone-p.jpg']));
  });
  it('OR05: a GALLERY orphan → row and app copy go (the copy in Photos is never touched)', () => {
    expect(o.files).toContain('gone-g.jpg');
  });
  it('OR06: attachments with living owners are untouched', () => {
    expect(o.rows.some((a) => a.id === 1 || a.id === 2)).toBe(false);
    expect(o.files.some((n) => n.startsWith('live-'))).toBe(false);
  });
  it('AT09: files no row references are selected', () => {
    expect([...o.files].sort()).toEqual(['gone-g.jpg', 'gone-p.jpg', 'gone-r.jpg', 'stray.jpg']);
  });
});
