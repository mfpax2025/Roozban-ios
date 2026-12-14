/** Ports the reminder use cases depend on (TECHNICAL-iOS §4, §7.3). */
import type { Clock } from '../../core/clock';
import type { Settings } from '../model/settings';
import type { Repositories } from '../repositories';

/** `notify/scheduler.sync()`: every write that changes reminders, payments or settings calls it. */
export interface NotifySync { sync(): Promise<void> }

export interface SettingsPort {
  read(): Settings;
  write<K extends keyof Settings>(key: K, value: Settings[K]): void;
}

export interface UseCaseDeps {
  readonly repos: Repositories;
  readonly clock: Clock;
  readonly notify: NotifySync;
  readonly settings: SettingsPort;
}
