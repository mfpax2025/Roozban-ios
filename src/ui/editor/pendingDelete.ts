/** Hand-off from the editor to Home: the reminder just deleted, so Home can show «یادآور حذف شد» with undo (L10). */
import type { DeletedReminder } from '../../domain/usecase/reminders';
import type { UseCaseDeps } from '../../domain/usecase/ports';

let pending: { d: UseCaseDeps; deleted: DeletedReminder } | null = null;

export const stashDeleted = (d: UseCaseDeps, deleted: DeletedReminder): void => { pending = { d, deleted }; };
export function takeDeleted(): { d: UseCaseDeps; deleted: DeletedReminder } | null {
  const p = pending;
  pending = null;
  return p;
}
