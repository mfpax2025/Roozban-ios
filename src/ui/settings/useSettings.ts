/** Settings state (TECHNICAL-iOS §12): every write goes to the store, then sync() (hard rule 12). */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { readSettings, writeSetting } from '../../data/settings';
import type { Settings } from '../../domain/model/settings';
import { applyDirection, reloadApp } from '../../i18n/rtl';
import { setLanguage } from '../../i18n/t';
import { readCamera, readStatus } from '../../notify/permissions';
import { appDeps } from '../../notify/runtime';

export interface Access { readonly notifications: boolean; readonly camera: boolean; readonly photosSave: boolean }

export function useSettings(setMode: (m: Settings['themeMode']) => void, onReload: (go: () => void) => void) {
  const [s, setS] = useState(readSettings);
  const [access, setAccess] = useState<Access | null>(null);
  useFocusEffect(useCallback(() => {
    void Promise.all([readStatus(), readCamera()]).then(([st, camera]) => setAccess({ notifications: st.notifications, photosSave: st.photosSave, camera }));
  }, []));

  const set = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    writeSetting(key, value);
    setS(readSettings());
    void appDeps().then((d) => d.notify.sync()); // categories are registered again when the default snooze changes
  }, []);
  return {
    s, access, set,
    setTheme(m: Settings['themeMode']) { set('themeMode', m); setMode(m); },
    setLanguageTo(l: Settings['language']) {
      setLanguage(l);
      set('language', l);
      if (applyDirection(l)) onReload(() => void reloadApp());
    },
  };
}
