import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { lightColors } from '../theme/colors';
import { ThemeProvider } from '../theme';
import { FinancialCard, type FinancialCardProps } from './FinancialCard';

const fin: FinancialCardProps = {
  id: 7, icon: 'bank', title: 'قسط بانک ملت', subtitle: 'قسط ۱۲ از ۳۶', amountText: '۴٬۲۰۰٬۰۰۰', whenText: 'امروز، ۱۰:۰۰',
  overdueDays: 0, dueToday: false, payable: false, received: false, enabled: true, attachmentCount: 0,
  onOpen: jest.fn(), onToggle: jest.fn(), onPaid: jest.fn(),
};
const showFin = (p: Partial<FinancialCardProps>) => render(<ThemeProvider><FinancialCard {...fin} {...p} /></ThemeProvider>);
const hasPaid = () => screen.queryByText('پرداخت شد') !== null;

describe('FinancialCard presentation', () => {
  it('upcoming: no Paid button, no badge', async () => {
    await showFin({});
    expect(hasPaid()).toBe(false);
    expect(screen.queryByText('سررسید امروز')).toBeNull();
  });

  it('due today: badge and Paid button; tap pays the real id after 350 ms', async () => {
    jest.useFakeTimers();
    const onPaid = jest.fn();
    await showFin({ dueToday: true, payable: true, onPaid });
    expect(screen.getByText('سررسید امروز')).toBeTruthy();
    await fireEvent.press(screen.getByText('پرداخت شد'));
    jest.advanceTimersByTime(350);
    expect(onPaid).toHaveBeenCalledWith(7);
    jest.useRealTimers();
  });

  it('overdue row of a switched-off reminder still shows Paid (LV2: P6 of R4); a due-today one does not', async () => {
    await showFin({ overdueDays: 2, payable: true, enabled: false });
    expect(hasPaid()).toBe(true);
    await screen.unmount();
    await showFin({ dueToday: true, payable: true, enabled: false });
    expect(hasPaid()).toBe(false);
  });

  it('overdue: overdueContainer surface, days-late badge, Paid shown', async () => {
    await showFin({ overdueDays: 5, payable: true });
    expect(screen.getByText('۵ روز تأخیر')).toBeTruthy();
    expect(hasPaid()).toBe(true);
    const surface = screen.getAllByRole('button')[0]!;
    expect(StyleSheet.flatten(surface.props.style).backgroundColor).toBe(lightColors.overdueContainer);
  });

  it('received check says «وصول شد»; disabled card hides the button', async () => {
    await showFin({ payable: true, received: true });
    expect(screen.getByText('وصول شد')).toBeTruthy();
    await screen.unmount();
    await showFin({ payable: true, enabled: false });
    expect(hasPaid()).toBe(false);
  });
});
