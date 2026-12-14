import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { setLanguage } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { addPhotos, deletePhoto, preparePhotos } from '../../src/photos/addPhotos';
import { EditorScreen } from '../../src/ui/editor/EditorScreen';
import { ThemeProvider } from '../../src/ui/theme';
import { reminder } from '../helpers/builders';
import { useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn() }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn(), launchCameraAsync: jest.fn(), requestCameraPermissionsAsync: jest.fn() }));
jest.mock('../../src/photos/addPhotos', () => ({ preparePhotos: jest.fn(), addPhotos: jest.fn(), deletePhoto: jest.fn() }));
jest.mock('../../src/photos/store', () => ({ photoFile: (n: string) => ({ uri: `file:///a/${n}` }), photoFiles: { remove: jest.fn() } }));

const picked = { canceled: false, assets: [{ uri: 'file:///picked.jpg', width: 1, height: 1 }] };
const photo = { storage: 'INTERNAL', location: 'u1.jpg', width: 10, height: 10, sizeBytes: 5 };
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(picked); });

const addFromLibrary = async () => {
  await fireEvent.press(screen.getByLabelText('افزودن تصویر'));
  await fireEvent.press(screen.getByText('انتخاب از گالری'));
};

describe('Editor photos (boards 120–127)', () => {
  it('new reminder: photo kept aside (Pending owner), attached to the new row only after Save; the screen launched the picker', async () => {
    (preparePhotos as jest.Mock).mockResolvedValue({ photos: [photo], savedInside: true });
    const { d } = await makeDeps('1405-08-11 10:00');
    (appDeps as jest.Mock).mockResolvedValue(d);
    await render(<ThemeProvider><EditorScreen id={null} /></ThemeProvider>);
    await screen.findByText('تصاویر');
    await addFromLibrary();
    expect(await screen.findByText('۱ از ۱۰')).toBeTruthy();
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('انتخاب از گالری')).toBeNull(); // sheet closed before the launch
    expect(screen.getByText('در داخل برنامه ذخیره شد')).toBeTruthy();
    expect(await d.repos.attachments.all()).toHaveLength(0);
    await fireEvent.changeText(screen.getByPlaceholderText('مثلاً اجاره خانه'), 'بیمه');
    await fireEvent.press(screen.getByText('ذخیره'));
    await waitFor(async () => expect(await d.repos.attachments.all()).toHaveLength(1));
    const [r] = await d.repos.reminders.all();
    expect((await d.repos.attachments.forOwner('REMINDER', r!.id)).map((a) => [a.location, a.position])).toEqual([['u1.jpg', 0]]);
  });

  it('saved reminder: Existing owner — rows change at once; ✕ removes the photo', async () => {
    const { d } = await makeDeps('1405-08-11 10:00');
    const id = await d.repos.reminders.save(reminder({ id: 0, title: 'اجاره' }));
    await d.repos.attachments.save({ ...photo, id: 0, ownerType: 'REMINDER', ownerId: id, position: 0, createdAt: 1 } as never);
    (appDeps as jest.Mock).mockResolvedValue(d);
    (addPhotos as jest.Mock).mockResolvedValue({ photos: [], savedInside: false, added: 0 });
    (deletePhoto as jest.Mock).mockImplementation(async (_d, a) => d.repos.attachments.delete(a.id));
    await render(<ThemeProvider><EditorScreen id={id} /></ThemeProvider>);
    expect(await screen.findByText('۱ از ۱۰')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('تصویر ۱ از ۱')); // thumbnail opens the viewer
    expect(await screen.findByText('۱ از ۱')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('بستن'));
    expect(screen.queryByText('۱ از ۱')).toBeNull();
    await addFromLibrary();
    await waitFor(() => expect(addPhotos).toHaveBeenCalledWith(expect.anything(), { type: 'REMINDER', id }, ['file:///picked.jpg']));
    await fireEvent.press(screen.getByLabelText('حذف تصویر ۱'));
    expect(await screen.findByText('۰ از ۱۰')).toBeTruthy();
  });
});
