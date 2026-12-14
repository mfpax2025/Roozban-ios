import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../theme';
import { ReminderCard, type ReminderCardProps } from './ReminderCard';

const rem: ReminderCardProps = {
  id: 3, title: 'قرص فشار خون', whenText: 'امروز، ۰۸:۰۰', frequencyLabel: 'روزانه', description: 'بعد از صبحانه', enabled: true,
  silent: false, lastDay: false, snoozedFrom: null, attachmentCount: 0, onOpen: jest.fn(), onToggle: jest.fn(),
};
const showRem = (p: Partial<ReminderCardProps>) => render(<ThemeProvider><ReminderCard {...rem} {...p} /></ThemeProvider>);

describe('ReminderCard presentation', () => {
  it('shows texts, silent icon, snoozed note, last-day chip and the attachment count', async () => {
    await showRem({ silent: true, lastDay: true, snoozedFrom: '۰۸:۰۰', attachmentCount: 2 });
    expect(screen.getByText('آخرین روز هر ماه')).toBeTruthy();
    expect(screen.getByLabelText('بی‌صدا، فقط لرزش')).toBeTruthy();
    expect(screen.getByText('به تعویق افتاد — زمان اصلی ۰۸:۰۰')).toBeTruthy();
    expect(screen.getByLabelText('۲ تصویر پیوست')).toBeTruthy();
  });

  it('toggle and open pass the real id', async () => {
    const onToggle = jest.fn();
    const onOpen = jest.fn();
    await showRem({ onToggle, onOpen });
    await fireEvent(screen.getByRole('switch'), 'valueChange', false);
    expect(onToggle).toHaveBeenCalledWith(3, false);
    await fireEvent.press(screen.getAllByRole('button')[0]!);
    expect(onOpen).toHaveBeenCalledWith(3);
  });
});
