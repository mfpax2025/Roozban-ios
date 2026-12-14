import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { summaryPages } from '../../domain/finance/monthSummary';
import { setLanguage } from '../../i18n/t';
import { NOW_F, seedFixtureF } from '../../../test/fixtures/fixtureF';
import { useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import { ThemeProvider } from '../theme';
import { SummaryPager } from './SummaryPager';

jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));

const pagesF = async () => {
  const { d } = await makeDeps(NOW_F);
  await seedFixtureF(d);
  return summaryPages(await d.repos.reminders.all(), await d.repos.payments.all(), d.clock.now(), d.clock.zone);
};
const show = async (onOpen = jest.fn(), overdue = 3) => {
  const pages = await pagesF();
  await render(<ThemeProvider><SummaryPager pages={pages} overdue={overdue} onOpen={onOpen} /></ThemeProvider>);
  await act(async () => {});
  return onOpen;
};
beforeEach(() => {
  setLanguage('fa');
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});

describe('SummaryPager (HP01–HP04, boards 50/51)', () => {
  it('HP01: page 0 — remaining, paid of total, overdue chip', async () => {
    await show();
    expect(screen.getByText('مانده این ماه، مهر ۱۴۰۵')).toBeTruthy();
    expect(screen.getByText('۳۵٬۳۵۰٬۰۰۰')).toBeTruthy();
    expect(screen.getByText('۱۵٬۰۰۰٬۰۰۰ از ۵۰٬۳۵۰٬۰۰۰ تومان پرداخت شد')).toBeTruthy();
    expect(screen.getByText('۳ معوق')).toBeTruthy();
  });

  it('HP02: page 1 — forecast, no chip; both pages share one height', async () => {
    await show();
    expect(screen.getByText('پیش‌بینی آبان ۱۴۰۵')).toBeTruthy();
    expect(screen.getByText('۲۷٬۷۰۰٬۰۰۰')).toBeTruthy();
    expect(screen.getByText('۰ از ۲۷٬۷۰۰٬۰۰۰ تومان پرداخت شد')).toBeTruthy();
    expect(screen.getAllByText(/معوق/)).toHaveLength(1);
    const buttons = screen.getAllByRole('button');
    await fireEvent(buttons[0]!, 'layout', { nativeEvent: { layout: { height: 120 } } });
    await fireEvent(buttons[1]!, 'layout', { nativeEvent: { layout: { height: 140 } } });
    expect(screen.getByTestId('summary-pager').props.style).toMatchObject({ height: 140 });
  });

  it('HP03: tapping page 1 opens summary 1405-08', async () => {
    const onOpen = await show();
    await fireEvent.press(screen.getAllByRole('button')[1]!);
    expect(onOpen).toHaveBeenCalledWith('1405-08');
  });

  it('Persian pager is rtl', async () => {
    await show();
    expect(screen.getByTestId('summary-pager').props.layoutDirection).toBe('rtl');
  });

  it('English pager is ltr with Latin digits', async () => {
    setLanguage('en');
    await show();
    expect(screen.getByTestId('summary-pager').props.layoutDirection).toBe('ltr');
    expect(screen.getByText('Remaining this month, Mehr 1405')).toBeTruthy();
    expect(screen.getByText('35,350,000')).toBeTruthy();
    expect(screen.getByText('3 overdue')).toBeTruthy();
  });

  it('page selection moves the selected dot', async () => {
    await show();
    expect(screen.getByTestId('dot-0')).toHaveStyle({ backgroundColor: '#13636F' });
    await fireEvent(screen.getByTestId('summary-pager'), 'pageSelected', { nativeEvent: { position: 1 } });
    expect(screen.getByTestId('dot-1')).toHaveStyle({ backgroundColor: '#13636F' });
  });
});
