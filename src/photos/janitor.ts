/** Start-up photo cleanup (Android v1.2 AT09, v1.3 §8 OR03–OR06; TECHNICAL-iOS §11). */
import { type PhotoFiles, orphans } from '../domain/photos/ownership';
import type { Repositories } from '../domain/repositories';
import { appDeps } from '../notify/runtime';
import { photoFiles } from './store';

/** Rows whose owner is gone and files no remaining row references are deleted (also deferred deletes, AT08). */
export async function cleanPhotos(repos: Repositories, files: PhotoFiles): Promise<void> {
  const names = await files.list(); // listed first: a file written after this is never touched
  const [rows, reminders, payments] = await Promise.all([repos.attachments.all(), repos.reminders.all(), repos.payments.all()]);
  const o = orphans(rows, new Set(reminders.map((r) => r.id)), new Set(payments.map((p) => p.id)), names);
  for (const a of o.rows) await repos.attachments.delete(a.id);
  for (const name of o.files) await files.remove(name);
}

let started = false;

/** Once per app start (not on every activation). */
export function startPhotoJanitor(): void {
  if (started) return;
  started = true;
  appDeps()
    .then((d) => cleanPhotos(d.repos, photoFiles))
    .catch((e: unknown) => console.warn('photo cleanup failed', e));
}
