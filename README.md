# روزبان for iPhone

Offline Persian (Solar Hijri) reminders with payment tracking, built with Expo (SDK 58) and TypeScript.
Debug build 1.0.0 runs in Expo Go; there is no network access in the app.

## Run on Windows + iPhone

1. Install Node.js LTS.
2. Install dependencies. If drive C: is nearly full, keep the npm cache on D::
   ```
   set npm_config_cache=D:\npm-cache
   set TMP=D:\npm-cache\tmp
   set TEMP=D:\npm-cache\tmp
   npm install
   ```
3. Install **Expo Go** (SDK 58) from the App Store on the iPhone. In Expo Go settings turn **App Updates** off so it does not move to another SDK.
4. Put the PC and the iPhone on the same Wi-Fi, then start the dev server:
   ```
   npx expo start --lan
   ```
5. Scan the QR code with the iPhone camera and open it in Expo Go.
6. If the iPhone cannot connect, allow Node.js through the Windows firewall on **Private** networks.

## Checks

```
npx tsc --noEmit
npx eslint .
npx jest
npx expo-doctor
npx expo export --platform ios --output-dir D:/npm-cache/tmp/export
```

## Docs

Specification `docs/ios/TECHNICAL-iOS.md`, plan `docs/ios/PLAN-iOS.md`, differences `docs/ios/BACKLOG.md`.
`docs/android/` is a read-only copy of the Android project's docs.
