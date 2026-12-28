# Third-party licenses and scope

The original first-party Book Worm software source and its associated documentation, including the web and Android implementations in this repository, are licensed under the [MIT License](LICENSE) by Hossein Zamaninasab. Third-party components, fonts, model data, generated or upstream tooling, and any material with separate notices remain under their respective licenses. The Book Worm name, logo, app icons and promotional artwork are not separately licensed for reuse by the MIT software license.

## Tracked and bundled components

| Component | License and notices |
| --- | --- |
| PDF.js | [Apache-2.0](app/vendor/LICENSE-pdfjs); [upstream](https://github.com/mozilla/pdf.js) |
| Tesseract.js | [Apache-2.0](app/vendor/LICENSE-tesseract-js); [upstream](https://github.com/naptha/tesseract.js) |
| Tesseract.js Core | [Apache-2.0](app/vendor/LICENSE-tesseract-core); [upstream](https://github.com/naptha/tesseract.js-core) |
| Tesseract fast OCR language data | [Apache-2.0](app/vendor/LICENSE-tessdata-fast); [upstream](https://github.com/tesseract-ocr/tessdata_fast) |
| Vazirmatn fonts | [SIL Open Font License 1.1 and package copyright](app/assets/LICENSE-Vazirmatn); [upstream](https://github.com/rastikerdar/vazirmatn) |
| Go runtime and standard library (optional compiled desktop launcher) | [BSD-style Go license](local/LICENSE-Go); [upstream](https://go.dev/LICENSE) |

The Android branch additionally includes Tesseract4Android and its bundled native OCR components, with their individual notices in [LICENSE-Tesseract4Android](https://github.com/hosseinzamaninasab/Book-Worm/blob/feature/android-beta/app/assets/LICENSE-Tesseract4Android), and uses [Capacitor](https://github.com/ionic-team/capacitor), AndroidX, and Gradle tooling under their upstream terms. Gradle wrapper scripts retain their Apache-2.0 headers. Development and build dependencies, including Playwright, retain the licenses provided with their packages.

See `vendor-lock.json`, `package-lock.json`, and the Android branch Gradle configuration for pinned dependencies and origins. This document does not replace any upstream license, notice, copyright statement, or obligation. User-imported books and other private content are not part of Book Worm's license.
