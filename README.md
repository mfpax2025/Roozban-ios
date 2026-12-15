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

## Build an installable test app (Codemagic)

1. Push this repository to GitHub, then add it in Codemagic (codemagic.io → Add application → GitHub).
   Codemagic reads `codemagic.yaml`.
2. Start the workflow **iOS unsigned test build**. It runs the checks, generates the iOS project,
   builds it in the Release configuration (JavaScript bundled inside, so the PC is not needed) and
   produces `Roozban-unsigned.ipa`.
3. Download the .ipa and install it on the iPhone with Sideloadly on Windows, signing in with your
   Apple ID. With a free Apple ID the app must be re-installed every 7 days.

The `ios/` folder is generated on the build machine and is never committed.

### Signed build (Ad Hoc)

Needs a paid Apple Developer membership. In that account create an Apple Distribution certificate
(export it as .p12 with a password) and an Ad Hoc provisioning profile for the App ID
`com.partertebat.dayguardian` that lists your iPhone's UDID. Upload them in Codemagic:

- Team settings → codemagic.yaml settings → Code signing identities → **iOS certificates**: upload
  the .p12, enter its password, give it a reference name.
- Same page → **iOS provisioning profiles**: upload the .mobileprovision.

Or add an App Store Connect API key (Team settings → Integrations → Developer Portal) and Codemagic
creates and renews both itself. Then start **iOS signed test build (Ad Hoc)** and install the .ipa.
Never commit .p12 / .mobileprovision files (git ignores them).

## Docs

Specification `docs/ios/TECHNICAL-iOS.md`, plan `docs/ios/PLAN-iOS.md`, differences `docs/ios/BACKLOG.md`.
`docs/android/` is a read-only copy of the Android project's docs.
