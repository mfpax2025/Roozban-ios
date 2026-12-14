/** Every photo is re-encoded (TECHNICAL-iOS §11): no metadata, long side ≤ 2048, JPEG 0.85. */
import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { fitSize } from '../domain/photos/sizing';
import { attachmentsDir } from './store';

export interface Imported {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
}

/** Decodes `uri` (orientation applied by the decoder), scales if needed, saves `attachments/<uuid>.jpg`. */
export async function importPhoto(uri: string): Promise<Imported> {
  const base = await ImageManipulator.manipulate(uri).renderAsync();
  const size = fitSize(base.width, base.height);
  const same = size.width === base.width && size.height === base.height;
  const image = same ? base : await ImageManipulator.manipulate(base).resize(size).renderAsync();
  const out = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  const target = new File(attachmentsDir(), `${randomUUID()}.jpg`);
  await new File(out.uri).move(target);
  dropPickerCopy(uri);
  return { name: target.name, width: out.width, height: out.height, sizeBytes: target.size };
}

/** The picker's / camera's temporary file in the cache is deleted after import (Android v1.2 §6.2). */
function dropPickerCopy(uri: string): void {
  try {
    const f = new File(uri);
    if (uri.startsWith(Paths.cache.uri) && f.exists) f.delete();
  } catch (e) {
    console.warn('temporary photo not deleted', e);
  }
}
