import { act, renderHook } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { usePhotoLaunchers } from './usePhotoLaunchers';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));

const library = ImagePicker.launchImageLibraryAsync as jest.Mock;
const camera = ImagePicker.launchCameraAsync as jest.Mock;
const cameraPermission = ImagePicker.requestCameraPermissionsAsync as jest.Mock;
type Target = { readonly type: 'PAYMENT'; readonly id: number };
const G1: Target = { type: 'PAYMENT', id: 41 };
const assets = (...uris: string[]) => ({ canceled: false, assets: uris.map((uri) => ({ uri, width: 1, height: 1 })) });

/** A picker result the test resolves later (the system sheet is "open" meanwhile). */
function deferred() {
  let resolve!: (v: unknown) => void;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
}

beforeEach(() => {
  jest.clearAllMocks();
  cameraPermission.mockResolvedValue({ granted: true });
});

describe('usePhotoLaunchers (I8, Android v1.6.2 §2.3)', () => {
  it('RX06/RX07: the target is kept in state across re-renders and the result goes to it', async () => {
    const open = deferred();
    library.mockReturnValue(open.promise);
    const first = jest.fn();
    const later = jest.fn();
    const { result, rerender } = await renderHook(({ cb }: { cb: jest.Mock }) => usePhotoLaunchers<Target>(cb), { initialProps: { cb: first } });
    let done!: Promise<void>;
    await act(async () => {
      done = result.current!.pickFromLibrary(G1, 0);
    });
    expect(result.current!.pending).toEqual(G1);
    await rerender({ cb: later });
    await rerender({ cb: later });
    expect(result.current!.pending).toEqual(G1);
    await act(async () => {
      open.resolve(assets('cache/a.jpg'));
      await done;
    });
    expect(first).not.toHaveBeenCalled();
    expect(later).toHaveBeenCalledWith(G1, ['cache/a.jpg']);
    expect(result.current!.pending).toBeNull();
  });

  it('PK01: selection limit = free slots; single picker for one; none when full', async () => {
    const { result } = await renderHook(() => usePhotoLaunchers<Target>(jest.fn()));
    library.mockResolvedValue({ canceled: true, assets: null });
    await act(() => result.current!.pickFromLibrary(G1, 1));
    expect(library).toHaveBeenLastCalledWith({
      mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 9, exif: false, quality: 1,
    });
    await act(() => result.current!.pickFromLibrary(G1, 9));
    expect(library).toHaveBeenLastCalledWith(expect.objectContaining({ allowsMultipleSelection: false, selectionLimit: 1 }));
    await act(() => result.current!.pickFromLibrary(G1, 10));
    expect(library).toHaveBeenCalledTimes(2);
  });

  it('RX09: cancelled → nothing handed over, pending cleared', async () => {
    const onPicked = jest.fn();
    library.mockResolvedValue({ canceled: true, assets: null });
    const { result } = await renderHook(() => usePhotoLaunchers<Target>(onPicked));
    await act(() => result.current!.pickFromLibrary(G1, 0));
    expect(onPicked).not.toHaveBeenCalled();
    expect(result.current!.pending).toBeNull();
  });

  it('RX08: camera asks permission just in time, then hands the photo to the target', async () => {
    const onPicked = jest.fn();
    camera.mockResolvedValue(assets('cache/cam.jpg'));
    const { result } = await renderHook(() => usePhotoLaunchers<Target>(onPicked));
    let ok = false;
    await act(async () => {
      ok = await result.current!.takePhoto(G1, 3);
    });
    expect(ok).toBe(true);
    expect(cameraPermission).toHaveBeenCalled();
    expect(camera).toHaveBeenCalledWith({ exif: false, quality: 1 });
    expect(onPicked).toHaveBeenCalledWith(G1, ['cache/cam.jpg']);
  });

  it('camera permission denied → false, camera not opened', async () => {
    cameraPermission.mockResolvedValue({ granted: false });
    const { result } = await renderHook(() => usePhotoLaunchers<Target>(jest.fn()));
    let ok = true;
    await act(async () => {
      ok = await result.current!.takePhoto(G1, 0);
    });
    expect(ok).toBe(false);
    expect(camera).not.toHaveBeenCalled();
  });

  it('a second launch while one is open is ignored; a failing picker clears pending', async () => {
    const open = deferred();
    library.mockReturnValueOnce(open.promise);
    const { result } = await renderHook(() => usePhotoLaunchers<Target>(jest.fn()));
    let done!: Promise<void>;
    await act(async () => {
      done = result.current!.pickFromLibrary(G1, 0);
    });
    await act(() => result.current!.pickFromLibrary({ type: 'PAYMENT', id: 7 }, 0));
    expect(library).toHaveBeenCalledTimes(1);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await act(async () => {
      open.resolve(Promise.reject(new Error('picker failed')));
      await done;
    });
    expect(warn).toHaveBeenCalled();
    expect(result.current!.pending).toBeNull();
    warn.mockRestore();
  });
});
