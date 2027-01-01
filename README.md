[![Book Worm — Read. Tap. Translate. Open-source reader for web and Android.](docs/book-worm-readme-banner.png)](https://hosseinzamaninasab.github.io/Book-Worm/)

# Book Worm

**Read. Tap. Translate.**

Book Worm is a free, open-source reader for textbooks, novels, comics, manga, manhwa and manhua. It combines reading, on-device text recognition (OCR), translation and vocabulary review so you do not have to switch between apps.

[Open Web App](https://hosseinzamaninasab.github.io/Book-Worm/) · **[Download Android APK 2.3.3 (ARM64)](https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.3/Book-Worm-2.3.3.apk)** · [Releases](https://github.com/hosseinzamaninasab/Book-Worm/releases) · [Contribute](#contribute)

<p dir="ltr"><a href="#english" lang="en">English</a> · <a href="#فارسی" lang="fa">فارسی</a> · <a href="#deutsch" lang="de">Deutsch</a> · <a href="#日本語" lang="ja">日本語</a> · <a href="#français" lang="fr">Français</a> · <a href="#العربية" lang="ar">العربية</a> · <a href="#русский" lang="ru">Русский</a> · <a href="#한국어" lang="ko">한국어</a> · <a href="#简体中文" lang="zh-Hans">简体中文</a> · <a href="#繁體中文" lang="zh-Hant">繁體中文</a></p>

## English

### Features

- **One reader, four formats:** PDF, DRM-free EPUB, CBZ and image ZIP. Bring your own files.
- **Reading layouts:** right-to-left manga, double-page comics, continuous webtoon scrolling, Fit, fullscreen and zoom. Long image-only PDF pages render in sharp, viewport-sized bands using the original file.
- **On-device OCR and in-page translation:** tap or double-tap text and speech bubbles, long-press words, and review or correct recognized text without leaving the page. Android 2.3.3 uses native PaddleOCR PP-OCRv6 for English comic/manga text; other OCR languages and web OCR are unchanged.
- **Reading and study tools:** bookmarks, per-book reading position, pronunciation (where supported), vocabulary and notes, Anki export, bilingual text export and local library backups.
- **Personalization:** six color palettes, light/dark/system appearance, and ten interface languages including Persian with RTL layout. Some advanced messages remain in English.
- **No mandatory account or API key:** free to use, with offline reading and OCR after initial setup. New online translations use MyMemory and require internet access; [provider limits](https://mymemory.translated.net/doc/usagelimits.php) apply.

### Install

| Platform | How to start |
| --- | --- |
| Web (desktop / phone / tablet) | [Open Book Worm](https://hosseinzamaninasab.github.io/Book-Worm/) |
| Windows, macOS, Linux | In Chrome or Edge, use the browser's install-site-as-app option to create a standalone PWA window and launcher icon. |
| iPhone / iPad | In Safari, use Share → Add to Home Screen. |
| Android | Download the official signed 2.3.3 APK for [ARM64](https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.3/Book-Worm-2.3.3.apk) or [x86_64](https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.3/Book-Worm-2.3.3-x86_64.apk), then open it to install. Requires Android 8.0+, a supported 64-bit CPU, and Android System WebView 120+. For Android 7 or 32-bit devices, [2.3.2](https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.2/Book-Worm-2.3.2.apk) remains available. |

The browser-managed PWA normally does not require administrator privileges; managed computers remain subject to organizational policies. The Android app is distributed through GitHub, not Google Play. Web and Android releases are versioned separately.

### How to use

1. Select **Import book**, choose your file, set the book language and translation language.
2. Select a reading layout that fits your book. For English comics use **English · Comic / Manga**; for vertical Japanese text select **Japanese · Vertical manga**.
3. Tap a word or speech bubble for translation. Choose single- or double-tap in **Settings → Translation & OCR**. Long-press for word selection; **More** lets you review the source or change the card position. Use **Study** for detailed OCR and vocabulary tools.
4. Save useful words or bookmarks. Use **Library → Full backup** to export books and study data before changing devices, browser profiles or removing the app.

### Privacy and limits

Books and OCR stay on your device. Online translation sends selected text (or a confirmed range) to MyMemory. You can turn it off in Settings. Saving translations for offline reading is optional and disabled by default; saved translations can be read offline. OCR can miss stylized or low-contrast lettering: check the original and scan a smaller region when needed. CBR/RAR, DRM-protected books and video playback are not supported. EPUB is reflowed rather than reproducing complex publisher layouts.

## Contribute

Bug reports, translations, accessibility improvements and code contributions are welcome. OCR fixes for comic lettering and Japanese column order are especially useful.

1. [Check existing issues](https://github.com/hosseinzamaninasab/Book-Worm/issues) or [report a bug](https://github.com/hosseinzamaninasab/Book-Worm/issues/new) with your device, browser, language pair, steps and expected result.
2. Fork the repo, create a branch, and make a focused change. Local development requires Node.js 22+:

```sh
git clone https://github.com/YOUR-USERNAME/Book-Worm.git
cd Book-Worm
git switch -c fix/your-change
npm ci
npm run build
npm test
npm start
```

Open <http://127.0.0.1:8765/SmartBook/>. For browser tests, run `npx playwright install --with-deps` followed by `npm run test:browser`.

3. Open a pull request with a short explanation and test results. For OCR changes, use original or public-domain test pages and report accuracy, scan time and memory use. Do not upload private books, credentials or study history.

[Architecture](ARCHITECTURE.md) · [Testing](TESTING.md) · [Backup format](PACKAGE.md) · [Changelog](CHANGELOG.md) · [Android source (2.3.3)](https://github.com/hosseinzamaninasab/Book-Worm/tree/android-v2.3.3) · [Optional private AI server](server/README.md)

## License and credits

First-party software: [MIT License](LICENSE). Third-party licenses: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Developed by [Hossein Zamaninasab](https://github.com/hosseinzamaninasab), in collaboration with **Zoro** (AI assistant), from design to development and testing.

## فارسی

<p dir="rtl" lang="fa"><strong>Book Worm (بوک ورم)</strong> کتاب‌خوان رایگان و متن‌بازی برای مطالعه کتاب‌های علمی، ادبی، رمان، کمیک، مانگا، مانهوا و مانها است. می‌توانید متن را همان‌جا که می‌خوانید تشخیص دهید، ترجمه کنید و واژه‌های جدید را یاد بگیرید؛ بدون جابه‌جایی بین چند برنامه.</p>

<h3 dir="rtl" lang="fa">امکانات</h3>

<ul dir="rtl" lang="fa">
<li>پشتیبانی از PDF، EPUB بدون DRM، CBZ و ZIP تصاویر.</li>
<li>مطالعه راست‌به‌چپ مانگا، نمایش دوصفحه‌ای کمیک، اسکرول پیوسته مانهوا و مانها، حالت تمام‌صفحه و Fit؛ نمایش صفحات بلند با استفاده از فایل اصلی.</li>
<li>تشخیص متن روی دستگاه (OCR)، ترجمه واژه و حباب گفتگو با یک یا دو بار لمس و امکان اصلاح متن تشخیص داده‌شده. در اندروید ۲.۳.۳ تشخیص متن انگلیسی کمیک و مانگا با PaddleOCR PP-OCRv6 انجام می‌شود؛ سایر زبان‌ها و OCR نسخه وب بدون تغییرند.</li>
<li>نشانک، ذخیره موقعیت مطالعه، تلفظ در زبان‌های پشتیبانی‌شده، مرور واژگان، یادداشت، خروجی Anki، متن دوزبانه و بکاپ کتابخانه.</li>
<li>شش تم، حالت روز و شب و ده زبان رابط کاربری از جمله فارسی راست‌چین.</li>
<li>بدون حساب یا کلید API اجباری؛ مطالعه و OCR پس از آماده‌سازی اولیه بدون اینترنت هم امکان‌پذیر است.</li>
</ul>

<h3 dir="rtl" lang="fa">نصب و شروع مطالعه</h3>

<ol dir="rtl" lang="fa">
<li><a href="https://hosseinzamaninasab.github.io/Book-Worm/">نسخه وب</a> را باز کنید. در Chrome یا Edge می‌توانید آن را به شکل وب‌اپ قابل نصب (PWA) با پنجره و آیکون اختصاصی نصب کنید. معمولا به دسترسی مدیر نیاز ندارد؛ البته سیاست‌های سازمان همچنان اعمال می‌شوند. در آیفون از Safari → Share → Add to Home Screen استفاده کنید.</li>
<li>برای اندروید ۸ به بالا با پردازنده ۶۴ بیتی و Android System WebView 120 یا جدیدتر، نسخه رسمی امضاشده ۲.۳.۳ را برای <a href="https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.3/Book-Worm-2.3.3.apk"><strong>ARM64 (بیشتر گوشی‌ها)</strong></a> یا <a href="https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.3/Book-Worm-2.3.3-x86_64.apk">x86_64</a> دانلود و نصب کنید. برای اندروید ۷ یا دستگاه‌های ۳۲ بیتی، <a href="https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.2/Book-Worm-2.3.2.apk">نسخه ۲.۳.۲</a> همچنان در دسترس است.</li>
<li>با Import book فایل و زبان مبدا و مقصد را انتخاب کنید. حالت مناسب مطالعه را انتخاب کنید و برای ترجمه روی متن یا حباب بزنید؛ تعداد لمس را در تنظیمات تغییر دهید.</li>
<li>برای انتقال کتاب‌ها و داده‌های مطالعه یا پیش از پاک کردن اطلاعات دستگاه، از Library → Full backup استفاده کنید.</li>
</ol>

<p dir="rtl" lang="fa"><strong>حریم خصوصی و محدودیت‌ها:</strong> فایل‌ها و OCR روی دستگاه باقی می‌مانند. ترجمه آنلاین فقط متن انتخاب‌شده یا محدوده تاییدشده را برای MyMemory ارسال می‌کند و تابع محدودیت‌های آن است. ذخیره ترجمه‌ها برای مطالعه آفلاین اختیاری و پیش‌فرض خاموش است. تشخیص برخی فونت‌ها و حباب‌های پیچیده ممکن است نیاز به بازبینی یا اسکن دستی داشته باشد. فایل‌های محافظت‌شده و CBR/RAR پشتیبانی نمی‌شوند.</p>

<p dir="rtl" lang="fa"><strong>مشارکت:</strong> از <a href="https://github.com/hosseinzamaninasab/Book-Worm/issues/new">گزارش باگ</a>، اصلاح ترجمه‌ها و مشارکت در کد استقبال می‌کنیم. راهنمای ساخت و تست در <a href="#contribute">بخش Contribute</a> آمده است. مجوز نرم‌افزار <a href="LICENSE">MIT</a> است.</p>

## Deutsch

Book Worm ist ein kostenloser, quelloffener Reader für PDF, EPUB, CBZ und ZIP. Lies Bücher und Comics, erkenne Texte lokal und übersetze Wörter oder Sprechblasen direkt auf der Seite. Die Online-Übersetzung über MyMemory benötigt Internet; OCR und vorbereitete Inhalte sind offline nutzbar.

[Web-App öffnen](https://hosseinzamaninasab.github.io/Book-Worm/) · [Android-APK](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.3) · [Mitwirken](#contribute)

## 日本語

Book Worm は PDF、EPUB、CBZ、ZIP に対応した無料のオープンソースリーダーです。マンガの吹き出しや単語を端末で認識し、ページ上で翻訳できます。原文と翻訳先の言語を選んで読み始めてください。新規のオンライン翻訳にはインターネットが必要です。

[Web版](https://hosseinzamaninasab.github.io/Book-Worm/) · [Android版](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.3) · [開発への参加](#contribute)

## Français

Lecteur libre et gratuit pour PDF, EPUB, CBZ et ZIP, avec OCR local et traduction directement dans la page. Les nouvelles traductions nécessitent Internet.

[Web](https://hosseinzamaninasab.github.io/Book-Worm/) · [Android](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.3) · [Contribuer](#contribute)

## العربية

<p dir="rtl" lang="ar">قارئ مجاني ومفتوح المصدر يدعم PDF وEPUB وCBZ وZIP، مع التعرف على النصوص على جهازك والترجمة مباشرة داخل الصفحة. تحتاج الترجمات الجديدة عبر الإنترنت إلى اتصال بالشبكة. <a href="https://hosseinzamaninasab.github.io/Book-Worm/">نسخة الويب</a> · <a href="https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.3">أندرويد</a> · <a href="#contribute">المساهمة</a>.</p>

## Русский

Бесплатная программа с открытым исходным кодом для чтения PDF, EPUB, CBZ и ZIP. Распознавайте текст на устройстве и переводите его прямо на странице. Для новых онлайн-переводов требуется интернет.

[Веб-версия](https://hosseinzamaninasab.github.io/Book-Worm/) · [Android](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.3) · [Участие в разработке](#contribute)

## 한국어

PDF, EPUB, CBZ, ZIP을 지원하는 무료 오픈 소스 리더입니다. 기기에서 텍스트를 인식하고 페이지 안에서 번역할 수 있습니다. 새 온라인 번역에는 인터넷 연결이 필요합니다.

[웹 앱](https://hosseinzamaninasab.github.io/Book-Worm/) · [Android](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.3) · [기여하기](#contribute)

## 简体中文

免费开源阅读器，支持 PDF、EPUB、CBZ 和 ZIP。在设备上识别文字并直接在页面内翻译。新的在线翻译需要网络连接。

[网页版](https://hosseinzamaninasab.github.io/Book-Worm/) · [Android](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.3) · [参与贡献](#contribute)

## 繁體中文

免費開源閱讀器，支援 PDF、EPUB、CBZ 和 ZIP。在裝置上辨識文字並直接在頁面內翻譯。新的線上翻譯需要網路連線。

[網頁版](https://hosseinzamaninasab.github.io/Book-Worm/) · [Android](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.3) · [參與貢獻](#contribute)
