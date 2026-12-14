/** Photo ownership (Android v1.2 §6.6, v1.3 §8, v1.6.1 §3; TECHNICAL-iOS §11). Pure over ports. */
import { type Attachment, type AttachmentOwnerType, MAX_PHOTOS } from '../model/attachment';
import type { AttachmentRepository } from '../repositories';

/** The app's photo files (`documentDirectory/attachments`). A copy in Photos is never touched. */
export interface PhotoFiles {
  list(): Promise<string[]>;
  exists(name: string): Promise<boolean>;
  remove(name: string): Promise<void>;
}

export interface Owner { readonly type: AttachmentOwnerType; readonly id: number }

/** AT01b/AT02b: positions for `picked` new photos after `count`; null when the owner is full. */
export function addPositions(count: number, picked: number): number[] | null {
  return count >= MAX_PHOTOS ? null : Array.from({ length: Math.min(picked, MAX_PHOTOS - count) }, (_, i) => count + i);
}

/** PK01: single picker for 1 remaining, multiple (max = remaining) for ≥ 2, none when full. */
export function pickerLimit(count: number): { readonly multiple: boolean; readonly max: number } | null {
  const max = MAX_PHOTOS - count;
  return max <= 0 ? null : { multiple: max > 1, max };
}

/** A photo already in the app folder, ready to become a row (`location`, size, storage used). */
export type NewPhoto = Pick<Attachment, 'storage' | 'location' | 'width' | 'height' | 'sizeBytes'>;

/** AT01b/AT02b: rows after the owner's last position, up to the limit; returns how many were added. */
export async function attachPhotos(repo: AttachmentRepository, owner: Owner, photos: readonly NewPhoto[], now: number) {
  const positions = addPositions((await repo.forOwner(owner.type, owner.id)).length, photos.length) ?? [];
  for (const [i, position] of positions.entries()) {
    await repo.save({ ...photos[i]!, id: 0, ownerType: owner.type, ownerId: owner.id, position, createdAt: now });
  }
  return positions.length;
}

/** AT03: row and app file deleted; the rest re-packed 0…n-1. */
export async function removePhoto(repo: AttachmentRepository, files: PhotoFiles, a: Attachment): Promise<void> {
  await repo.delete(a.id);
  await files.remove(a.location);
  const rest = await repo.forOwner(a.ownerType, a.ownerId);
  for (const [position, p] of rest.entries()) if (p.position !== position) await repo.save({ ...p, position });
}

/** AT04/AT05: all photos of `from` move to `to`, order kept (call inside the ledger transaction). */
export async function movePhotos(repo: AttachmentRepository, from: Owner, to: Owner): Promise<void> {
  for (const a of await repo.forOwner(from.type, from.id)) await repo.save({ ...a, ownerType: to.type, ownerId: to.id });
}

/** AT07: rows go at once; their files are removed when the undo snackbar ends (or by the janitor). */
export async function detachPhotos(repo: AttachmentRepository, owner: Owner): Promise<Attachment[]> {
  const rows = await repo.forOwner(owner.type, owner.id);
  for (const a of rows) await repo.delete(a.id);
  return rows;
}

/** AT08: undo restores only the rows whose file still exists. */
export async function restorePhotos(repo: AttachmentRepository, files: PhotoFiles, rows: readonly Attachment[]) {
  for (const a of rows) if (await files.exists(a.location)) await repo.restore(a);
}

/** AT09, OR03–OR06: rows whose owner is gone, and files no remaining row references. */
export function orphans(
  rows: readonly Attachment[], reminderIds: ReadonlySet<number>, paymentIds: ReadonlySet<number>, fileNames: readonly string[],
): { rows: Attachment[]; files: string[] } {
  const alive = (a: Attachment) => (a.ownerType === 'REMINDER' ? reminderIds : paymentIds).has(a.ownerId);
  const kept = new Set(rows.filter(alive).map((a) => a.location));
  return { rows: rows.filter((a) => !alive(a)), files: fileNames.filter((f) => !kept.has(f)) };
}
