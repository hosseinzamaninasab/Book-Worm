# Book Worm for Android — development beta

The Android wrapper is developed only on `feature/android-beta`, based on the verified Book Worm web reader 2.3.0. The stable `main` and GitHub Pages deployment remain independent.

## Beta 7

- Fix physical Android touch routing in both comic reading and the Study layout. Single/double tap preferences apply to comic text in either layout; long press remains word selection. Disable native WebView and reader double-tap zoom, including blank areas; explicit zoom controls remain available.
- The Fit button now resets a zoomed layout to width and toggles width/full-page when already at 100%, including Study on narrow Android screens and continuous strips. Its accessible label describes the next action. The layout dialog retains explicit Fit width and zoom controls.
- Full screen uses the native Android system-bar controller plus the independent reader layout, rather than WebView browser fullscreen. The on-screen exit button and Android Back restore controls and system bars. The compact return-to-reading icon matches its neighboring outline icons without a tinted button.
- Version `2.3.0-beta.7` (23007), application ID `io.github.hosseinzamaninasab.bookworm.beta.reader7`. Side-by-side debug install; use Full backup / restore to transfer existing reading data. Stable web app remains independent.

## Beta 6 (previous)

- Configure single- or double-tap dialogue translation (single by default); long press selects a word. When Automatic OCR is enabled, text recognition remains local and does not send anything to MyMemory until the reader selects text. Comic OCR is warmed without running expensive full-page background recognition on very tall pages.
- If automatic online translation is enabled, readable selected text is translated even when the OCR result is marked incomplete. The card retains the warning and does not permanently auto-save uncertain translations. Explicit correction and retry are available; automatic online translation off still sends no selected text without an explicit request.
- More expands actual source and repair tools, including a persistent Auto/Top/Bottom card position control. The card is constrained to the reading and visual viewport, respecting system-bar and display cutout safe insets in immersive mode, zoom, and when the keyboard opens.
- Native OCR addresses comic-font glyph conflicts with bounded alternate recognition; numeric changes need independent evidence. Private reference screenshots do not enter the repository.
- Version `2.3.0-beta.6` (23006), application ID `io.github.hosseinzamaninasab.bookworm.beta.reader6`, side-by-side debug install; use Full backup / restore to transfer a library between separate beta installs. No production signing, public release, or change to the stable web branch.

## Beta 5

- Reading a comic uses a native-only, nonblocking quick translation overlay without switching the document into Study mode or resizing its scroll viewport. Short tap selects the dialogue; long press selects a word. Explicit Study and region selection remain available. Original/translation view choices remain available for text books, not normal comic reading. The upper duplicate progress display is removed and zoom alternatives are in the reading layout dialog.
- The OCR path checks light/dark closed balloons and text geometry, with zoom-invariant selection, bounded re-render/recognition, missing-line retries and measured alternatives for suspicious tokens. It does not globally replace letter/number lookalikes. Incomplete readings are indicated and can be rescanned or corrected. The user's source correction is separate from translated text and anchored to the page geometry; repeated OCR retains corrections and the original source PDF.
- The quick card aborts superseded selections and closes when its balloon scrolls out of view. There is one status at a time, and retrying an online translation uses the selected text rather than rescanning the image. Existing online/offline preference semantics remain; only deliberately selected text is sent to MyMemory and permanent storage remains opt-in.
- Fix the first-touch dropdown issue by opening the themed dialog after the opening gesture, retaining keyboard focus and avoiding accidental dismissal/selection. Separate offline book availability, saved translations and online translation availability in Settings.
- Version `2.3.0-beta.5` (23005), application ID `io.github.hosseinzamaninasab.bookworm.beta.reader`, side-by-side debug install. No new provider, production signing, or public release.
- The Android instrumentation workflow uses original synthetic long PDFs and additional varied synthetic raster bubbles, not the user's private file. The native UI browser workflow exercises actual touch input, delayed mock translations, source correction, layout stability, and capture of the prior and revised UI with an identical original synthetic document. Actual phone performance and the user's four reference OCR errors require private-device re-test.
- P2 items already present: bounded continuous webtoon bands, independent per-book layout/RTL, spreads and bookmarks/offset restoration. A split-half wide-page reader, series-level glossary and cross-file chapter chain are future work, not claimed complete.

## Beta 4 (previous)

- The online service remains MyMemory. When online translation is enabled, opening a book or beginning a tap OCR may warm its HTTPS connection with a header-only request: no book text, language pair or document identity is transmitted. This is nonblocking and rate limited.
- Repeating the same successful translation within the active reading session uses a bounded volatile cache, cleared on app background, book switch or online-translation disablement. Permanent offline storage still requires the existing explicit option. Identical pending taps do not restart the request. Status distinguishes OCR from waiting for the translation service; the 12-second timeout is identified clearly.
- Version `2.3.0-beta.4` (23004), application ID `io.github.hosseinzamaninasab.bookworm.beta.online`. Installs alongside earlier test packages. No provider switch or additional permissions.
- Cold HTTPS and external translation response times depend on the user's actual network. The device smoke test verifies the cache and request behavior with synthetic mocked translations, not the live provider's latency.

## Beta 3 (previous)

- Native English comic region OCR uses the Apache-2.0 [Tesseract4Android 4.9.0](https://github.com/adaptech-cz/Tesseract4Android) OpenMP library, pinned in Gradle and verified by SHA-256 in CI. It uses the bundled English model locally; no external OCR service or telemetry. The closed-bubble isolation approach is inspired by [Seeneva](https://github.com/Seeneva/seeneva-reader-android) (no code or models copied).
- One PDF region render, light/dark bubble normalization, word geometry, and bounded missing-line retries; the existing local WebAssembly engine remains the fallback for other layouts and languages. OCR timing is measured separately from network translation.
- Themed single-choice menus follow all six palettes and light/dark appearance; a compact accessible return-to-reading button sits in the header.
- Application ID `io.github.hosseinzamaninasab.bookworm.beta.comic`, name Book Worm Beta 3, version `2.3.0-beta.3` (23003). Installs alongside earlier betas without deleting their data.

## Beta 2 (previous)

- Android application ID: `io.github.hosseinzamaninasab.bookworm.beta.perf` (side-by-side performance beta; beta.1 stays installed and its data stays intact).
- Android version: `2.3.0-beta.2`, version code 23002, min SDK 24, target/compile SDK 36.
- Capacitor 8.7.2, JDK 21, Gradle 8.14.3, Node 24. The APK includes local HTML, fonts, PDF/image reader and offline OCR models; it does not load the public website in a remote WebView.
- Only Android's Internet permission is declared. Document import uses Android's file chooser, and export uses the Storage Access Framework, with bounded chunk transfer and explicit destination selection. No broad filesystem access, accounts, analytics, ads, or remote code updates.
- Native phone Back dismisses overlays before backgrounding the reader. Default automatic online translation sends only selected text to MyMemory; offline saving remains opt-in. Speech uses an installed offline Android TTS voice if available.
- Native recognition leases one worker per scan, reusing the last language for up to 45 seconds. The version-matched offline SIMD core is selected when supported and the original core is retained as a fallback. Automatic full-page/background OCR is off on new Android installs; tap OCR and the manual Scan page action remain available. Full-size source images remain intact.
- The APK is an experimental debug-signed beta with app-private storage; automatic Android cloud backup is disabled. Use the reader’s Full backup feature before uninstalling or migrating. Do not assume separate debug builds share a signing key. A consistent release signing key and production application ID will be agreed with the owner separately.

## Build

Install Android SDK 36 and build tools 36.0.0 under an SDK whose licenses you have accepted yourself, plus JDK 21 and Node 24.

```sh
npm ci
npm test
npm run android:debug
```

The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`. For a non-production test package, use the `Android Beta` GitHub Actions artifact `Book-Worm-Android-beta` (includes SHA-256 and package metadata). No GitHub Release or store submission is done by this workflow.

## Phone-test checklist

1. Check the APK checksum, install the beta on an Android device with Android System WebView 120+.
2. Open with internet disabled; verify welcome, settings, font, branding, and language preferences.
3. Import a small personal PDF, EPUB, CBZ or ZIP that you have permission to use. Confirm original image quality, page layout, zoom, and speech bubble OCR in flight mode.
4. Enable internet and choose an appropriate translation target; tap a word, sentence and paragraph; toggle offline translation storage and verify saved text across restart in flight mode.
5. Export a full backup using Android’s Save dialog, inspect the saved file and import it. Confirm bookmarks, progress, notes and saved translations persist. Use a disposable test book before trying a large library.
6. Check native Back, orientation, keyboard, day/night themes, and local text-to-speech if your voice is installed.
7. Report device model, Android/System WebView version, exact step, and screenshot if something fails. Do not share private books or credentials in issues.

Built by Hossein Zamaninasab in collaboration with Zoro (AI assistant). The beta is not a Google Play release; production distribution requires the owner's review.
