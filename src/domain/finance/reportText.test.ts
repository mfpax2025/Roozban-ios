/**
 * @jest-environment node
 */
import type { DateNames } from '../../core/format/jalaliText';
import enDict from '../../i18n/en';
import faDict from '../../i18n/fa';
import { NOW_F, seedFixtureF } from '../../../test/fixtures/fixtureF';
import { androidShareText, fixtureG } from '../../../test/fixtures/fixtureG';
import { payment } from '../../../test/helpers/builders';
import { TEHRAN, at, jd, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import type { FinCategory } from '../model/finance';
import { archiveReport } from './archiveReport';
import { type ReportTexts, reportText } from './reportText';

const texts = (dict: Record<string, string>, persian: boolean): ReportTexts => {
  const pick = (p: string, n: number) => Array.from({ length: n }, (_, i) => dict[`${p}_${i}`]!);
  const names: DateNames = { months: pick('jalali_months', 12), weekdays: pick('weekdays_long', 7), today: '', tomorrow: '' };
  const text = (key: string, ...args: string[]) => dict[key]!.replace(/%(\d)\$s/g, (_m, n: string) => args[Number(n) - 1]!);
  const categories = {
    INSTALLMENT: dict.fin_category_installment!, CHECK: dict.fin_category_check!,
    RENT: dict.fin_category_rent!, GENERAL: dict.fin_category_general!,
  };
  return { text, names, categories, persian };
};
const FA = texts(faDict, true);
const EN = texts(enDict, false);
const ALL = new Set<FinCategory>();
const MEHR = { year: 1405, month: 7 };
const ABAN = { year: 1405, month: 8 };

describe('reportText on fixture G (Android v1.4 §12)', () => {
  const report = archiveReport(fixtureG(), MEHR, ABAN, ALL, TEHRAN);

  it('Persian share text, character for character (copied from the Android doc)', () => {
    const expected = androidShareText('v1.4/TECHNICAL-v1.4.md', 'Share text — fixed truth:');
    expect(expected.split('\n')).toHaveLength(13);
    expect(reportText(report, FA, TEHRAN)).toBe(expected);
  });

  it('English mirror', () => {
    expect(reportText(report, EN, TEHRAN)).toBe([
      '⁨روزبان⁩ payment report',
      'From Mehr 1405 to Aban 1405 · All categories',
      'Total paid: 46,100,000 Toman (4 payments, 1 late)',
      'Checks received: 18,000,000 Toman (1 checks)',
      '',
      'Aban 1405 — 26,900,000 Toman',
      '• قسط وام رسالت (3 of 10) — 11,900,000 — due 11 Aban, paid 11 Aban',
      '• چک آقای رضایی — 18,000,000 — due 5 Aban, collected 5 Aban (collected)',
      '• اجاره خانه — 15,000,000 — due 1 Aban, paid 1 Aban',
      '',
      'Mehr 1405 — 19,200,000 Toman',
      '• قسط بانک ملت (12 of 36) — 4,200,000 — due 30 Mehr, paid 30 Mehr',
      '• اجاره خانه — 15,000,000 — due 1 Mehr, paid 2 Mehr (1 days late)',
    ].join('\n'));
  });

  it('a month whose only row is a collected check shows «۰ تومان» and the check', () => {
    const check = payment({
      title: 'چک آقای رضایی', category: 'CHECK', checkDirection: 'RECEIVED', amount: 18_000_000, installmentNumber: null,
      installmentTotal: null, status: 'PAID', dueAt: at('1405-09-05 10:00'), dueEpochDay: jd('1405-09-05'),
      paidAt: at('1405-09-05 11:00'),
    });
    const azar = { year: 1405, month: 9 };
    const lines = reportText(archiveReport([check], azar, azar, ALL, TEHRAN), FA, TEHRAN).split('\n');
    const g = androidShareText('v1.4/TECHNICAL-v1.4.md', 'Share text — fixed truth:').split('\n');
    expect(lines.slice(-2)).toEqual([
      `${FA.names.months[8]} ۱۴۰۵ — ۰ ${faDict.fin_amount_unit}`, g[7]!.replace(/آبان/g, FA.names.months[8]!),
    ]);
  });

  it('category filter text: chosen names joined by «، »', () => {
    const r = archiveReport(fixtureG(), MEHR, ABAN, new Set<FinCategory>(['RENT', 'INSTALLMENT']), TEHRAN);
    expect(reportText(r, FA, TEHRAN).split('\n')[1]).toBe(
      `از ${FA.names.months[6]} ۱۴۰۵ تا ${FA.names.months[7]} ۱۴۰۵ · ${faDict.fin_category_installment}، ${faDict.fin_category_rent}`);
    expect(reportText(r, EN, TEHRAN).split('\n')[1]).toBe('From Mehr 1405 to Aban 1405 · Installment, Rent');
  });
});

describe('reportText on fixture F (Android v1.1 §7.2)', () => {
  it('Mordad–Mehr 1405 Persian text (empty month line included)', async () => {
    const { d } = await makeDeps(NOW_F);
    await seedFixtureF(d);
    const r = archiveReport(await d.repos.payments.all(), { year: 1405, month: 5 }, MEHR, ALL, TEHRAN);
    expect(reportText(r, FA, TEHRAN)).toBe(androidShareText('v1.1/TECHNICAL-v1.1.md', '### 7.2 Share text'));
  });
});
