import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { readSettings } from '../src/data/settings';
import { bootstrapLanguage } from '../src/i18n/bootstrap';
import { reloadApp } from '../src/i18n/rtl';
import { useNotificationResponses } from '../src/notify/responses';
import { useNotifyActivation } from '../src/notify/runtime';
import { startPhotoJanitor } from '../src/photos/janitor';
import { ThemeProvider, fontFiles } from '../src/ui/theme';

export default function RootLayout() {
  const [reloading] = useState(bootstrapLanguage);
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  useNotifyActivation();
  useEffect(startPhotoJanitor, []);
  useNotificationResponses(!reloading && (fontsLoaded || !!fontError));
  useEffect(() => {
    if (reloading) void reloadApp();
  }, [reloading]);
  if (reloading || (!fontsLoaded && !fontError)) return null;
  return (
    <ThemeProvider initialMode={readSettings().themeMode}>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}
