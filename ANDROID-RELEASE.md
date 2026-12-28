# Book Worm for Android | 2.3.2 release candidate

This is an unpublished Android 2.3.2 release candidate, based on [Android 2.3.1](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.1). The web edition and GitHub Pages remain independent. Android development stays on its own branch. The previously signed Android release stays available until this candidate passes CI, owner-controlled signing and physical-device verification.

### Candidate changes

- Study mode now applies the selected single/double-tap gesture to ordinary text PDFs and EPUBs as well as comics. A blank margin cannot arm a second tap; separate words do not count as a pair.
- The existing Fit control toggles width and page fitting for ordinary books as well as comics, and navigation buttons do not trigger a double-tap zoom.
- The translation provider, local OCR engine, app identity and signing process are unchanged.
- The packaged reader has been tested with synthetic selectable-text PDF and EPUB fixtures and real touch events in Chromium with the Android bridge simulated. Android device CI and an owner-signed physical-device test are still required.

- Public application ID: `io.github.hosseinzamaninasab.bookworm`. Version: 2.3.2 (23009).
- Development build: `io.github.hosseinzamaninasab.bookworm.dev`. Its debug certificate is not the public app's signing certificate.
- Android 7.0 (API 24) or later, Android System WebView 120 or newer. The preceding reader was tested on Android 15 emulator; Beta 7 was also tested successfully by the developer on a Redmi K60 Ultra. The 2.3.2 candidate awaits Android device CI and a new physical-device test.
- All book rendering and OCR are local, including PDF, DRM-free EPUB, CBZ and image ZIP. Native comic OCR and the bundled OCR models work offline. Tapping selected text for a new online translation uses MyMemory; its network availability, limits and recognition quality vary. Saving translations for later offline access is optional and disabled by default.
- In ordinary PDF/EPUB Study and comic/Webtoon layouts, choose single or double tap for translation. Long press selects a word. Fit, fullscreen, themes, automatic local OCR, quick translation cards, source correction and full backup/restore are included.
- No account is required. Internet permission supports online translation; no broad storage permission or hosted PDF upload. The app does not download comics from external catalogs.
- The beta and development IDs are distinct from the stable app. Export a full backup from the beta, then restore it in the public app. Keep the beta installed until your data is confirmed.
- Created by Hossein Zamaninasab in collaboration with Zoro (AI assistant). The About dedication and original Book Worm branding are retained.

## Build and verification

Use Node 24, JDK 21, Android SDK 36 and build-tools 36.0.0:

```sh
npm ci
npm test
npm run android:prepare
cd android
./gradlew --no-daemon :app:assembleDebug :app:assembleRelease :app:assembleDebugAndroidTest
```

The CI workflow runs the existing three Android device smoke tests and web/browser checks. It builds an unsigned release, checks the public ID, version, non-debuggable manifest, APK alignment, bundled assets and native code parity with the tested development build. Its unsigned APK is **not installable** and must not be published as a release download.

## Owner-controlled release signing

Follow [Android's official signing guide](https://developer.android.com/studio/publish/app-signing). Only the owner should hold the encrypted keystore and passphrase. Reuse the existing owner-controlled key that signed the stable release. Do not generate a replacement; for initial setup only, creation uses JDK keytool outside the project checkout in a private local terminal. Keep the passphrase out of shell arguments, chat, logs, Git, and CI. Make two owner-controlled encrypted backups and verify the keystore opens before first publishing. Never overwrite an existing signing key.

After ALL CI gates pass, download the unsigned candidate from that exact commit, verify the CI checksum and source commit, and sign locally using the official Android SDK build-tools:

```sh
apksigner sign --ks /path/to/private/bookworm-release.p12 \
  --ks-key-alias bookworm-release \
  --out Book-Worm-2.3.2.apk Book-Worm-2.3.2-unsigned.apk
apksigner verify --verbose --print-certs Book-Worm-2.3.2.apk
zipalign -c -P 16 4 Book-Worm-2.3.2.apk
sha256sum Book-Worm-2.3.2.apk > SHA256SUMS.txt
```

Verify the signing certificate fingerprint against the owner's local keystore, inspect the package name and version, and test the signed release on the phone (including backup/restore). Publish only the signed APK and checksum, never the keystore. Future direct-distributed updates must preserve this ID, certificate and an increasing version code. The eventual Google Play plan can use the same app signing key through Play App Signing with a separate upload key, subject to Google's applicable requirements and registration at that time.
