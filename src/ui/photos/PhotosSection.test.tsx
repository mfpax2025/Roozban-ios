import { fireEvent, render, screen } from '@testing-library/react-native';
import { setLanguage } from '../../i18n/t';
import { ThemeProvider } from '../theme';
import { AddPhotoSheet } from './AddPhotoSheet';
import { PhotosSection } from './PhotosSection';
import type { Thumb } from './useEditorPhotos';

jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));

const thumbs = (n: number): Thumb[] => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, uri: `file:///p${i}.jpg`, storage: 'INTERNAL' }));
const ui = (el: React.ReactElement) => render(<ThemeProvider>{el}</ThemeProvider>);
beforeEach(() => setLanguage('fa'));

describe('PhotosSection (boards 120–125)', () => {
  it('empty: «۰ از ۱۰» and the hint; the add tile asks for the sheet', async () => {
    const onAdd = jest.fn();
    await ui(<PhotosSection photos={[]} onAdd={onAdd} onRemove={jest.fn()} />);
    expect(screen.getByText('۰ از ۱۰')).toBeTruthy();
    expect(screen.getByText('حداکثر ۱۰ تصویر — رسید، چک یا قرارداد')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('افزودن تصویر'));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('one photo: counter and ✕ passes the index; no hint', async () => {
    const onRemove = jest.fn();
    await ui(<PhotosSection photos={thumbs(1)} onAdd={jest.fn()} onRemove={onRemove} />);
    expect(screen.getByText('۱ از ۱۰')).toBeTruthy();
    expect(screen.queryByText(/حداکثر/)).toBeNull();
    await fireEvent.press(screen.getByLabelText('حذف تصویر ۱'));
    expect(onRemove).toHaveBeenCalledWith(0);
  });

  it('full (10): add tile disabled, «حداکثر ۱۰ تصویر» shown', async () => {
    const onAdd = jest.fn();
    await ui(<PhotosSection photos={thumbs(10)} onAdd={onAdd} onRemove={jest.fn()} />);
    expect(screen.getByText('۱۰ از ۱۰')).toBeTruthy();
    expect(screen.getByText('حداکثر ۱۰ تصویر')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('افزودن تصویر'));
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('English uses Latin digits', async () => {
    setLanguage('en');
    await ui(<PhotosSection photos={thumbs(2)} onAdd={jest.fn()} onRemove={jest.fn()} />);
    expect(screen.getByText('2 of 10')).toBeTruthy();
  });
});

describe('AddPhotoSheet (boards 126/127)', () => {
  it('only requests a launch: camera / library, free slots, storage line', async () => {
    const onRequest = jest.fn();
    await ui(<AddPhotoSheet count={6} storage="GALLERY" onRequest={onRequest} onChangeStorage={jest.fn()} onClose={jest.fn()} />);
    expect(screen.getByText('۴ جای خالی از ۱۰')).toBeTruthy();
    expect(screen.getByText('گالری گوشی')).toBeTruthy();
    await fireEvent.press(screen.getByText('دوربین'));
    await fireEvent.press(screen.getByText('انتخاب از گالری'));
    expect(onRequest.mock.calls).toEqual([['camera'], ['library']]);
  });
});
