/**
 * Screen-level photo launchers (I8: TECHNICAL-iOS §11, Android v1.6.2 §2.3). Sheets and menus only
 * request a launch; the screen calls these. The target owner is kept in screen state until the result.
 */
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useRef, useState } from 'react';
import { pickerLimit } from '../../domain/photos/ownership';

export type PickedHandler<T> = (target: T, uris: string[]) => void | Promise<void>;

export function usePhotoLaunchers<T>(onPicked: PickedHandler<T>) {
  const [pending, setPending] = useState<T | null>(null);
  const target = useRef<T | null>(null);
  const handler = useRef(onPicked);
  useEffect(() => {
    handler.current = onPicked;
  }, [onPicked]);

  const run = useCallback(async (t: T, launch: () => Promise<ImagePicker.ImagePickerResult>) => {
    if (target.current !== null) return;
    target.current = t;
    setPending(t);
    try {
      const r = await launch();
      if (!r.canceled && r.assets.length > 0) await handler.current(t, r.assets.map((a) => a.uri));
    } catch (e) {
      console.warn('photo picker failed', e);
    } finally {
      target.current = null;
      setPending(null);
    }
  }, []);

  /** Library: selection limit = free slots (single picker for one); nothing when the owner is full. */
  const pickFromLibrary = useCallback(async (t: T, count: number) => {
    const limit = pickerLimit(count);
    if (!limit) return;
    const options = { allowsMultipleSelection: limit.multiple, selectionLimit: limit.max };
    await run(t, () => ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], ...options, exif: false, quality: 1 }));
  }, [run]);

  /** Camera with just-in-time permission; false when it is not granted. */
  const takePhoto = useCallback(async (t: T, count: number): Promise<boolean> => {
    if (!pickerLimit(count)) return true;
    if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) return false;
    await run(t, () => ImagePicker.launchCameraAsync({ exif: false, quality: 1 }));
    return true;
  }, [run]);

  return { pending, pickFromLibrary, takePhoto };
}
