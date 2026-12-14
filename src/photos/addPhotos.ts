/** AddPhotos / RemovePhoto for an existing owner (TECHNICAL-iOS §11; Android v1.3 B6: saved at once). */
import type { Clock } from '../core/clock';
import type { Attachment } from '../domain/model/attachment';
import { type NewPhoto, type Owner, addPositions, attachPhotos, removePhoto } from '../domain/photos/ownership';
import type { Repositories } from '../domain/repositories';
import type { SettingsPort } from '../domain/usecase/ports';
import { importPhoto } from './importer';
import { photoFiles, saveCopy } from './store';

export interface PhotoDeps {
  readonly repos: Repositories;
  readonly clock: Clock;
  readonly settings: SettingsPort;
}

export interface Prepared {
  readonly photos: NewPhoto[];
  /** GALLERY was chosen but a copy could not be added to Photos → «در داخل برنامه ذخیره شد». */
  readonly savedInside: boolean;
}

/** Imports at most `free` photos into the app folder; a photo that cannot be read is skipped. */
export async function preparePhotos(d: Pick<PhotoDeps, 'settings'>, uris: readonly string[], free: number): Promise<Prepared> {
  const storage = d.settings.read().photoStorage;
  const photos: NewPhoto[] = [];
  for (const uri of uris.slice(0, Math.max(free, 0))) {
    try {
      const p = await importPhoto(uri);
      photos.push({ storage: await saveCopy(p.name, storage), location: p.name, width: p.width, height: p.height, sizeBytes: p.sizeBytes });
    } catch (e) {
      console.warn('photo import failed', e);
    }
  }
  return { photos, savedInside: storage === 'GALLERY' && photos.some((p) => p.storage === 'INTERNAL') };
}

/** Picked photos → rows of `owner` (positions after the last one; none when full). */
export async function addPhotos(d: PhotoDeps, owner: Owner, uris: readonly string[]): Promise<Prepared & { added: number }> {
  const count = (await d.repos.attachments.forOwner(owner.type, owner.id)).length;
  const prepared = await preparePhotos(d, uris, addPositions(count, uris.length)?.length ?? 0);
  return { ...prepared, added: await attachPhotos(d.repos.attachments, owner, prepared.photos, d.clock.now()) };
}

/** AT03: the row and the app file go; a copy in Photos is never touched. */
export const deletePhoto = (d: Pick<PhotoDeps, 'repos'>, a: Attachment): Promise<void> =>
  removePhoto(d.repos.attachments, photoFiles, a);
