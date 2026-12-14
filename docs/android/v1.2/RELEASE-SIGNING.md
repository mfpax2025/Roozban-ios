# Release signing — روزبان

The signing key is the app's identity. **Lose it and you can never update the app** on Bazaar or
Myket. Do these steps once, on your own computer, outside the repository.

## 1. Create the key

```bash
mkdir -p ~/keys/roozban
keytool -genkeypair -v \
  -keystore ~/keys/roozban/roozban-release.jks \
  -alias roozban \
  -keyalg RSA -keysize 4096 -validity 10000
```

Use a strong password (store and key password may be the same). The name/organisation questions
are free text.

## 2. Back it up

Copy `roozban-release.jks` **and** the passwords to two separate safe places (e.g. an encrypted USB
stick and a password manager). Never commit them.

## 3. Tell Gradle where it is

Create `keystore.properties` in the project root (it is git-ignored):

```properties
storeFile=/home/<you>/keys/roozban/roozban-release.jks
storePassword=…
keyAlias=roozban
keyPassword=…
```

On Windows use forward slashes: `storeFile=C:/Users/<you>/keys/roozban/roozban-release.jks`.

## 4. Build and verify

```bash
./gradlew bundleRelease assembleRelease
apksigner verify -v --print-certs app/build/outputs/apk/release/Roozban_<version>_<code>_<yyyyMMdd>.apk
```

Expect "Verified using v2 scheme: true" and "v3 scheme: true".

## 5. Stores

- **Cafe Bazaar / Myket:** upload `Roozban_<version>_<code>_<yyyyMMdd>.apk` (from `app/build/outputs/apk/release/`). Every future update must be signed with the
  same key.
- **Google Play:** upload `app-release.aab`. Play App Signing re-signs it. To keep **one** identity
  across all stores, choose "Use existing app signing key" when enrolling and upload this key with
  Google's PEPK tool; otherwise Play's copy will have a different signature from the Bazaar/Myket APK.

## 6. Every release

Copy `app/build/outputs/mapping/release/mapping.txt` to `release-archive/<version>/` and back it up.
It is the only way to read a crash stack trace from the shrunk app.
