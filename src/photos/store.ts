/** The app's photo files and the INTERNAL / GALLERY choice (TECHNICAL-iOS §11). */
import { Directory, File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import type { PhotoStorage } from '../domain/model/attachment';
import type { PhotoFiles } from '../domain/photos/ownership';

const folder = () => new Directory(Paths.document, 'attachments');

/** `documentDirectory/attachments`, created on first use. */
export function attachmentsDir(): Directory {
  const d = folder();
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

export const photoFile = (name: string): File => new File(folder(), name);

export const photoFiles: PhotoFiles = {
  list: async () => {
    const d = folder();
    return d.exists ? d.list().filter((e) => e instanceof File).map((f) => f.name) : [];
  },
  exists: async (name) => photoFile(name).exists,
  remove: async (name) => void (photoFile(name).exists && photoFile(name).delete()),
};

/**
 * GALLERY: the app copy is always kept (add-only access cannot read Photos back) and a copy is added
 * to Photos. Denied or failed → 'INTERNAL' (the screen shows «در داخل برنامه ذخیره شد»).
 */
export async function saveCopy(name: string, storage: PhotoStorage): Promise<PhotoStorage> {
  if (storage === 'INTERNAL') return 'INTERNAL';
  try {
    if (!(await MediaLibrary.requestPermissionsAsync(true)).granted) return 'INTERNAL';
    await MediaLibrary.Asset.create(photoFile(name).uri);
    return 'GALLERY';
  } catch (e) {
    console.warn('saving to Photos failed', e);
    return 'INTERNAL';
  }
}
