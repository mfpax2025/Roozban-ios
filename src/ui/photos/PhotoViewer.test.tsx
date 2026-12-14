import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';
import { setLanguage } from '../../i18n/t';
import { ThemeProvider } from '../theme';
import { PhotoViewer } from './PhotoViewer';
import type { Thumb } from './useEditorPhotos';

jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => {}) }));

const thumbs: Thumb[] = [
  { key: 'a', uri: 'file:///a.jpg', storage: 'INTERNAL' },
  { key: 'b', uri: 'file:///b.jpg', storage: 'GALLERY' },
];
const show = async (props: Partial<React.ComponentProps<typeof PhotoViewer>> = {}) => {
  const onDelete = jest.fn();
  const onClose = jest.fn();
  await render(<ThemeProvider><PhotoViewer photos={thumbs} initial={1} owner="REMINDER" title="اجاره خانه" onDelete={onDelete} onClose={onClose} {...props} /></ThemeProvider>);
  return { onDelete, onClose };
};
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

describe('PhotoViewer (boards 130–133)', () => {
  it('shows «۲ از ۲», the title and the gallery source; share goes through expo-sharing', async () => {
    await show();
    expect(screen.getByText('۲ از ۲')).toBeTruthy();
    expect(screen.getByText('اجاره خانه · از گالری گوشی')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('اشتراک‌گذاری تصویر'));
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///b.jpg', { mimeType: 'image/jpeg' });
  });

  it('delete: reminder wording + «نسخهٔ گالری گوشی پاک نمی‌شود.» for a gallery photo; confirm deletes that index', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { onDelete } = await show();
    await fireEvent.press(screen.getByLabelText('حذف تصویر'));
    expect(alert.mock.calls[0]!.slice(0, 2)).toEqual(['این تصویر از یادآور حذف شود؟', 'نسخهٔ گالری گوشی پاک نمی‌شود.']);
    await act(async () => alert.mock.calls[0]![2]![1]!.onPress!());
    expect(onDelete).toHaveBeenCalledWith(1);
  });

  it('payment owner wording; an app-only photo has no gallery note; English', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    setLanguage('en');
    await show({ owner: 'PAYMENT', initial: 0 });
    await fireEvent.press(screen.getByLabelText('Delete photo'));
    expect(alert.mock.calls[0]![0]).toBe('Remove this photo from the payment?');
    expect(alert.mock.calls[0]![1]).toBeUndefined();
  });

  it('deleting the only photo closes the viewer', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { onClose } = await show({ photos: [thumbs[0]!], initial: 0 });
    await fireEvent.press(screen.getByLabelText('حذف تصویر'));
    await act(async () => alert.mock.calls[0]![2]![1]!.onPress!());
    expect(onClose).toHaveBeenCalled();
  });
});
