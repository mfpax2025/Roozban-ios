/** Permission adapter for onboarding (TECHNICAL-iOS §10): the only place that touches the OS dialogs. */
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';
import type { Grants, Step } from '../domain/onboarding/steps';

export interface Status extends Grants {
  /** Notifications denied and the system will not ask again → «باز کردن تنظیمات». */
  readonly notificationsBlocked: boolean;
}

export async function readStatus(): Promise<Status> {
  const [n, p] = await Promise.all([Notifications.getPermissionsAsync(), MediaLibrary.getPermissionsAsync(true)]);
  return { notifications: n.granted, photosSave: p.granted, notificationsBlocked: !n.granted && !n.canAskAgain };
}

/** Asks the system for `step`; never throws — a failure counts as denied. */
export async function request(step: Step): Promise<void> {
  try {
    if (step === 'NOTIFICATIONS') {
      await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
    } else {
      await MediaLibrary.requestPermissionsAsync(true);
    }
  } catch (e) {
    console.warn('permission request failed', e);
  }
}

export const openSettings = (): Promise<void> => Linking.openSettings();

/** Camera is asked just in time (§10); Settings only shows the current state. */
export async function readCamera(): Promise<boolean> {
  return (await ImagePicker.getCameraPermissionsAsync()).granted;
}
