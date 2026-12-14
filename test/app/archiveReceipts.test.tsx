import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { MAX_PHOTOS } from '../../src/domain/model/attachment';
import { attachPhotos } from '../../src/domain/photos/ownership';
import { setLanguage, t } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { addPhotos } from '../../src/photos/addPhotos';
import { ThemeProvider } from '../../src/ui/theme';
import Archive from '../../app/archive/index';
import { NOW_G, fixtureG } from '../fixtures/fixtureG';
import { reminder } from '../helpers/builders';
import { useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return { router: { back: jest.fn(), push: jest.fn() }, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn() }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn(), launchCameraAsync: jest.fn(), requestCameraPermissionsAsync: jest.fn() }));
jest.mock('../../src/photos/addPhotos', () => ({ addPhotos: jest.fn() }));

const photo = (n: number) => ({ storage: 'INTERNAL' as const, location: `r${n}.jpg`, width: 1, height: 1, sizeBytes: 1 });
/** Fixture G; G1 «قسط وام رسالت» (id 1) has `have` receipts. */
const open = async (have = 0) => {
  const { d } = await makeDeps(NOW_G);
  for (const p of fixtureG()) {
    await d.repos.payments.restore(p);
    await d.repos.reminders.restore(reminder({ id: p.reminderId, title: p.title, finance: null }));
  }
  await attachPhotos(d.repos.attachments, { type: 'PAYMENT', id: 1 }, Array.from({ length: have }, (_, i) => photo(i)), 1);
  (appDeps as jest.Mock).mockResolvedValue(d);
  (addPhotos as jest.Mock).mockImplementation(async (deps, owner, uris: string[]) =>
    ({ photos: [], savedInside: false, added: await attachPhotos(deps.repos.attachments, owner, uris.map((_, i) => photo(100 + i)), 2) }));
  await render(<ThemeProvider><Archive /></ThemeProvider>);
  await fireEvent.press(await screen.findByRole('tab', { name: t('archive_tab_payments') }));
  return d;
};
const menu = (title: string) => fireEvent.press(screen.getByRole('button', { name: `${t('payment_detail_more_cd')} ${title}` }));
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

describe('Archive receipts (boards 208-215, v1.6.2 §2)', () => {
  it('RX06: ⋮ → «افزودن رسید» → library returns 1 image: attached to PAYMENT(1), 📎 1, snackbar; sheet closed before the picker', async () => {
    const d = await open();
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///x.jpg', width: 1, height: 1 }] });
    await menu('قسط وام رسالت');
    await fireEvent.press(screen.getByText(t('archive_menu_add_receipt')));
    expect(screen.getByText(t('receipt_sheet_header', 'قسط وام رسالت', 'آبان ۱۴۰۵'))).toBeTruthy();
    await fireEvent.press(screen.getByText(t('add_photo_gallery')));
    expect(await screen.findByText(t('receipt_added_snackbar'))).toBeTruthy();
    expect(screen.queryByText(t('add_photo_gallery'))).toBeNull();
    expect(addPhotos).toHaveBeenCalledWith(expect.anything(), { type: 'PAYMENT', id: 1 }, ['file:///x.jpg']);
    expect((await d.repos.attachments.forOwner('PAYMENT', 1)).length).toBe(1);
    expect(await screen.findByLabelText(t('attachment_count_cd', '۱'))).toBeTruthy();
  });

  it('RX09: picker cancelled: nothing attached, no snackbar', async () => {
    const d = await open();
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({ canceled: true, assets: null });
    await menu('قسط وام رسالت');
    await fireEvent.press(screen.getByText(t('archive_menu_add_receipt')));
    await fireEvent.press(screen.getByText(t('add_photo_gallery')));
    await waitFor(() => expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(1));
    expect(addPhotos).not.toHaveBeenCalled();
    expect(screen.queryByText(t('receipt_added_snackbar'))).toBeNull();
    expect(await d.repos.attachments.forOwner('PAYMENT', 1)).toHaveLength(0);
  });

  it('RX04: at the limit «افزودن رسید» is disabled with «حداکثر ۱۰ تصویر»', async () => {
    await open(MAX_PHOTOS);
    await menu('قسط وام رسالت');
    expect(screen.getByText(t('photos_max', '۱۰'))).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: new RegExp(t('archive_menu_add_receipt')) })).toBeDisabled();
  });

  it('English: header and menu strings', async () => {
    setLanguage('en');
    await open();
    await fireEvent.press(screen.getByRole('button', { name: `${t('payment_detail_more_cd')} قسط وام رسالت` }));
    await fireEvent.press(screen.getByText('Add receipt'));
    expect(screen.getByText(/Receipt for:/)).toBeTruthy();
  });
});
