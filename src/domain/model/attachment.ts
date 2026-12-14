/** Photo attachments (Android v1.2 §6.1; iOS limit 10). */
export type AttachmentOwnerType = 'REMINDER' | 'PAYMENT';
export type PhotoStorage = 'INTERNAL' | 'GALLERY';

export const MAX_PHOTOS = 10;

export interface Attachment {
  readonly id: number;
  readonly ownerType: AttachmentOwnerType;
  readonly ownerId: number;
  readonly storage: PhotoStorage;
  readonly location: string; // INTERNAL: file name in the app's attachments folder; GALLERY: asset id.
  readonly width: number; readonly height: number; readonly sizeBytes: number;
  readonly position: number; // 0..MAX_PHOTOS-1, order shown.
  readonly createdAt: number;
}
