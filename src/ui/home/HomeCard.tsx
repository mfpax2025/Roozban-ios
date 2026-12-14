/** One Home row: maps a section item to the right card; handlers always get the real id (rule 15). */
import { group } from '../../core/format/amountText';
import { toLocal } from '../../core/zone';
import { isReminderPayable, isRowPayable } from '../../domain/finance/payability';
import type { HomeItem } from '../../domain/home/sections';
import type { FinCategory } from '../../domain/model/finance';
import { getLanguage, t } from '../../i18n/t';
import { FinancialCard } from '../cards/FinancialCard';
import { ReminderCard } from '../cards/ReminderCard';
import { clock, reminderWhen, subtitle, weekdaysText, whenText } from './cardText';
import { FinishedCard } from './FinishedCard';
import type { HomeData } from './useHome';

const ICON = { INSTALLMENT: 'bank', CHECK: 'card', RENT: 'home', GENERAL: 'receipt' } as const satisfies Record<FinCategory, string>;
export interface HomeActions {
  toggle: (reminderId: number, on: boolean) => void; markPaid: (paymentId: number) => void;
  payReminder: (reminderId: number) => void; finish: (reminderId: number) => void;
}
const noop = () => {}; // the editor arrives in a later phase

export function HomeCard({ item, data, on }: { item: HomeItem; data: HomeData; on: HomeActions }) {
  const { now, zone } = data;
  const count = (type: 'REMINDER' | 'PAYMENT', id: number) => data.attachments.filter((a) => a.ownerType === type && a.ownerId === id).length;
  const amount = (n: number) => group(n, getLanguage() === 'fa');
  if (item.kind === 'finished') {
    const f = item.reminder.finance!;
    return <FinishedCard id={item.id} title={item.reminder.title} total={f.installmentTotal ?? 0} bank={f.bank} onFinish={on.finish} />;
  }
  if (item.kind === 'payment') {
    const p = item.payment;
    return (
      <FinancialCard
        id={p.reminderId} icon={ICON[p.category]} title={p.title} subtitle={subtitle(p, p.installmentNumber ?? 0, p.frequency ?? 'ONCE')}
        amountText={amount(p.amount)} whenText={whenText(p.dueAt, now, zone)} overdueDays={item.overdueDays} dueToday={item.overdueDays === 0}
        payable={isRowPayable(p, now, zone)} received={p.checkDirection === 'RECEIVED'} enabled={item.reminder?.enabled ?? true}
        attachmentCount={count('PAYMENT', p.id)} onOpen={noop} onToggle={on.toggle} onPaid={() => on.markPaid(item.id)}
      />
    );
  }
  const r = item.reminder;
  const f = r.finance;
  const when = reminderWhen(r, item.at, now, zone);
  if (f) {
    const number = f.installmentsPaidBefore + data.payments.filter((p) => p.reminderId === r.id).length + 1;
    return (
      <FinancialCard
        id={r.id} icon={ICON[f.category]} title={r.title} subtitle={subtitle(f, number, r.recurrence.kind)} amountText={amount(f.amount)}
        whenText={when} overdueDays={0} dueToday={item.at !== null && toLocal(item.at, zone).epochDay === toLocal(now, zone).epochDay}
        payable={isReminderPayable(r, now, zone)} received={f.checkDirection === 'RECEIVED'} enabled={r.enabled}
        attachmentCount={count('REMINDER', r.id)} onOpen={noop} onToggle={on.toggle} onPaid={on.payReminder}
      />
    );
  }
  const original = r.snoozedUntil !== null && r.nextTriggerAt !== null && r.snoozedUntil !== r.nextTriggerAt ? clock(r.nextTriggerAt, zone) : null;
  return (
    <ReminderCard
      id={r.id} title={r.title} whenText={when} frequencyLabel={t(`frequency_${r.recurrence.kind.toLowerCase()}`)}
      description={r.description || weekdaysText(r)} enabled={r.enabled} silent={!r.soundEnabled} lastDay={false}
      monthlyNote={r.recurrence.kind === 'MONTHLY' && r.recurrence.dayOfMonth === 31 ? t('editor_monthly_short_note') : undefined}
      snoozedFrom={original} attachmentCount={count('REMINDER', r.id)} onOpen={noop} onToggle={on.toggle}
    />
  );
}
