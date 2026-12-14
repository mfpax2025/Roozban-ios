import { payment } from '../../test/helpers/builders';
import type { Attachment } from '../domain/model/attachment';
import * as m from './mappers';

describe('payment and attachment mappers', () => {
  it.each([
    payment(),
    payment({ status: 'PAID', paidAt: 9, category: 'CHECK', checkDirection: 'RECEIVED', checkNumber: '77', sayadId: '1234567890123456', counterparty: 'رضا', installmentNumber: null, installmentTotal: null, frequency: null }),
    payment({ category: 'RENT', bank: '', installmentNumber: null, installmentTotal: null, frequency: 'ONCE' }),
  ])('round-trips payment %#', (p) => {
    expect(m.paymentOf({ ...m.paymentRow(p), id: p.id })).toEqual(p);
  });

  it('stores blank payment text as NULL and rejects unknown status', () => {
    const row = m.paymentRow(payment({ bank: '' }));
    expect(row).toMatchObject({ bank: null, checkNumber: null, sayadId: null, counterparty: null });
    expect(m.paymentOf({ ...row, id: 1, status: 'LATE' })).toBeNull();
  });

  it('round-trips attachments and rejects unknown owner or storage', () => {
    const a: Attachment = {
      id: 4, ownerType: 'PAYMENT', ownerId: 3, storage: 'GALLERY', location: 'ph://x', width: 1080,
      height: 1920, sizeBytes: 200_000, position: 9, createdAt: 11,
    };
    const row = { ...m.attachmentRow(a), id: 4 };
    expect(m.attachmentOf(row)).toEqual(a);
    expect(m.attachmentRow(a)).not.toHaveProperty('id');
    expect(m.attachmentOf({ ...row, ownerType: 'NOTE' })).toBeNull();
    expect(m.attachmentOf({ ...row, storage: 'CLOUD' })).toBeNull();
  });
});
