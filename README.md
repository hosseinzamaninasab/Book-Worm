[![Book Worm — Read. Tap. Translate. Open-source reader for web and Android.](docs/book-worm-readme-banner.png)](https://hosseinzamaninasab.github.io/Book-Worm/)

# Book Worm

**One reading space for textbooks, novels, manga and webtoons. Install it like an app, open your own books, and translate individual words or dialogue without leaving the page.**

Created and developed by [Hossein Zamaninasab](https://github.com/hosseinzamaninasab), in collaboration with **Zoro** (AI assistant), from ideas and design to development and testing. Built for curious minds and lovers of science, literature, novels, comics, manga, manhwa and manhua.

[Open Web App](https://hosseinzamaninasab.github.io/Book-Worm/) · **[Download Android APK (2.3.2)](https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.2/Book-Worm-2.3.2.apk)** · [Releases](https://github.com/hosseinzamaninasab/Book-Worm/releases) · [Contribute](#contribute)

<p dir="ltr"><a href="#english" lang="en">English</a> · <a href="#فارسی" lang="fa">فارسی</a> · <a href="#deutsch" lang="de">Deutsch</a> · <a href="#日本語" lang="ja">日本語</a> · <a href="#français" lang="fr">Français</a> · <a href="#العربية" lang="ar">العربية</a> · <a href="#русский" lang="ru">Русский</a> · <a href="#한국어" lang="ko">한국어</a> · <a href="#简体中文" lang="zh-Hans">简体中文</a> · <a href="#繁體中文" lang="zh-Hant">繁體中文</a></p>

## Why Book Worm?

Book Worm is built for reading first. Instead of switching between a document viewer, a translation website and a vocabulary notebook, readers can do all three in one place.

- **Open instantly, install when you want.** Use the web edition in a browser on desktop, tablet or phone, or install it as a Progressive Web App (PWA) with its own window and launcher icon. Browser-managed installation generally does not require administrator privileges or a separate desktop installer; on managed work or school computers, availability depends on the organization's browser and security policies.
- **Bring your own library.** Read local PDF, DRM-free EPUB, CBZ and image ZIP files. Scientific textbooks, novels, comics, manga, manhwa and manhua have purpose-built reading layouts rather than a single generic PDF viewer.
- **Translate within the story.** Tap or double-tap text and speech bubbles for a compact translation card; long-press for a word. Review or correct the recognized source in place. No copying dialogue into another app.
- **Local OCR, sharp long pages.** Text recognition runs on the device, including image-only pages and supported Persian, Japanese, Korean and Chinese text. Very tall webtoon pages render in viewport-sized bands using the original file rather than recompressing an entire strip.
- **Keep reading from where you left off.** Each book remembers its reading position, layout, direction, bookmarks and translation language. Local backups can move books and study data between supported devices and editions.
- **Language learning is part of the reader.** Listen to supported speech voices, save vocabulary, review notes, export words to Anki and prepare selected translations for offline reading. The main interface supports ten languages, including Persian with RTL layout.
- **Free, open source and lightweight to start.** No required Book Worm account, browser extension, API-key setup or separate AI server for the standard reading and translation workflow. Offline reading and OCR work after the web app's initial setup; new online translations require internet access and are subject to MyMemory's limits. An optional private AI server is available for advanced users.

Book Worm combines an installable cross-platform reader, local OCR and on-page translation. It isn't a bulk book-translation exporter or a browser page translator; its focus is the reading experience, with acknowledged limits for difficult lettering and machine translation.

### Install the web edition on a computer

1. Open [Book Worm](https://hosseinzamaninasab.github.io/Book-Worm/) in Chrome or Microsoft Edge.
2. Select the install icon in the address bar if shown, or use the browser's **Install page as app** / **Install this site as an app** option.
3. Launch Book Worm from your app launcher, Start menu or desktop shortcut (depending on your browser and operating system).

The installed PWA runs within the browser's security model and keeps its local data in the browser profile. It is not a system-wide native installation and does not bypass company policies. Keep a full backup before clearing site data or changing profiles.

[Chrome web app installation](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DDesktop) · [Microsoft Edge PWAs](https://learn.microsoft.com/microsoft-edge/progressive-web-apps/ux)

## Book Worm for Android

**The first public native Android release is available!** It is a standalone, owner-signed app with bundled local reading and OCR; it does not load the website inside a remote WebView.

| Platform | Get started |
| --- | --- |
| Android | **[Download Book Worm 2.3.2 (.apk)](https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.2/Book-Worm-2.3.2.apk)** · [Release notes and verification](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.2) |
| iOS, desktop and browser | [Open Book Worm Web](https://hosseinzamaninasab.github.io/Book-Worm/) |

- Local PDF, DRM-free EPUB, CBZ and image ZIP reader, with long webtoon strips and on-device speech-bubble OCR.
- Single- or double-tap translation, long-press word selection, quick translation cards, fullscreen and Fit, themes and local backups.
- OCR works offline. New online translations use MyMemory; saved translations are available offline when you opt in to saving them. No account is required.
- Requires Android 7.0 (API 24) or newer and Android System WebView 120+. Tested in the Android 15 emulator and on the developer's Redmi K60 Ultra. Other physical models may behave differently.
- Install the signed APK from GitHub Releases. If you have an earlier development beta, export a full library backup and restore it in the official app before removing the beta.

Android releases and the web edition are versioned independently. The app is currently distributed via GitHub rather than Google Play. Source and build instructions are available at the [Android release tag](https://github.com/hosseinzamaninasab/Book-Worm/tree/android-v2.3.2).

## Comic, manga and webtoon reader (Web 2.4.1)

Import a local CBZ, image ZIP, PDF or EPUB, then choose a reading layout. Existing books keep their previous Study layout until you select a new one in Settings → Comic reader layouts.

- **Manga:** single-page right-to-left, with reversible arrow keys, swipes and optional page-edge taps.
- **Western comics:** double-page spreads with an optional separate cover. Wide pages stay whole; compact screens automatically use a single page.
- **Manhwa / Manhua:** seamless vertical scrolling with width fitting, no gaps between image pages, and bounded image loading. The last visible page and its vertical offset are restored.
- Per-book reading direction, layout, sizing, zoom, dim/grayscale/sepia filters and bookmarked pages. Jump via the progress slider, number input, or chapter folder contents. The full-screen button hides the reader controls in comic reading and Study; use the exit button or Escape to return. Fit switches between width and full-page views in all layouts, including textbooks and novels. Pinch or use the zoom buttons; double-tap no longer zooms the document or navigation controls.
- Tap a speech bubble for a quick translation card without leaving the comic page. Choose single- or double-tap translation in Settings → Translation & OCR for both Study and comic reading; long press selects a word. More expands source correction, retry and card positioning. **Study** remains available for detailed region OCR and vocabulary tools. Comic presentation does not automatically scan surrounding pages.
- **Long image-only PDFs:** webtoon layout is suggested when a very tall page is detected near the beginning. Sharp viewport bands preserve the original file and avoid scaling a whole strip to a tiny canvas. Tap lettering for local speech-bubble OCR and a quick translation; choose Study for detailed work and the compact book icon to return near the same spot. Stylized lettering may still need a manual region scan. Offline OCR also supports original Korean and Simplified/Traditional Chinese lettering; select the source language at import.
- A full Book Worm backup carries the book's comic preferences, bookmarks and last position. No new cloud service, catalog scraper, or copyrighted sample artwork is included.

This is a local reader for user-provided files. CBR/RAR and animated donghua/video playback are not supported.

## English

Book Worm is an installable multilingual reader for phones, tablets and computers. PDF pages retain their original layout. It also supports comics and manga. Speech bubbles, stylized lettering and vertical Japanese are active areas of development.

### OCR review and optional AI

When many words have low recognition confidence, scan a smaller region. For an optional second opinion on a text selection or speech bubble, the [private desktop server](server/README.md) supports OpenAI, Claude and Gemini. It requires your own credentials and may incur costs. It is disabled on GitHub Pages.

### Translate pages and chapters

In **Settings → Translation & OCR → Prepare translations for offline reading**, choose the current page, a range, or the current chapter if the book has a table of contents. **Check range** works locally. It shows how many new requests and approximately how many characters are needed. Scan image pages first. **Translate online & save** sends missing text only after confirmation and stores it for later offline reading. This explicit action works independently of the automatic translation and offline-save switches. Choose **Whole book** to include all pages. **Continue reading** keeps the job running in the open reader. Browsers can suspend inactive tabs. Use Settings to reopen progress. Closing the dialog with × stops the job. Stop and check again to skip completed sections.

**Export bilingual text** downloads a local UTF-8 text file with original paragraphs and available translations, including markers for missing pages or passages. It works offline after checking the range. Keep exported books private. [Provider limits](https://mymemory.translated.net/doc/usagelimits.php) can interrupt longer jobs.

For consistent word lookups, choose **Edit translation → Use for matching words in this book**. This rule matches capitalization and target language. A correction at a specific occurrence takes priority. Uncheck the option and save to remove the shared rule. It does not rewrite machine-translated paragraphs.

### Start reading

1. [Open the reader](https://hosseinzamaninasab.github.io/Book-Worm/). Tap-to-translate is on by default. Selected text is sent to MyMemory only when a translation is needed. Turn it off in Settings → Translation & OCR. Enable **Save translations for offline reading** to keep future results on this device (off by default).
2. Select **Import book** and choose a PDF, EPUB, CBZ or ZIP. Set **Book language** and **Translate to** together. For example, read a German textbook in English and a Japanese manga in German. Each book remembers its own destination.
3. Tap a word or sentence. **Listen** uses your browser’s speech engine in the original language. Save words and notes, hide meanings during review, or export saved words for Anki.
   Choose **Paragraph** to translate a longer passage. Book Worm automatically translates supported split selections and flags differing numbers for review.
4. On iPhone or iPad, open the site in Safari and choose **Share → Add to Home Screen**. On Android, install the [official signed APK](https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.2), or use the browser’s install menu for the web edition.

| Reading a book | Choose |
| --- | --- |
| Textbook, novel or general nonfiction | English, Persian, German, Japanese (horizontal), French, Arabic, Russian, Korean, Simplified or Traditional Chinese |
| English comic or webtoon | English · Comic / Manga |
| Japanese manga with vertical dialogue | Japanese · Vertical manga |
| Translation language | English, Persian, German, Japanese, French, Arabic, Russian, Korean, Simplified or Traditional Chinese |

Book Worm opens in English. Settings → General provides English, Persian, German, Japanese, French, Arabic, Russian, Korean, Simplified Chinese and Traditional Chinese for the main reader controls. Some advanced status messages remain in English. New books default to English as the translation language unless you have saved a different preference. Use the arrows beside a selected word to move one word at a time within its block. A missed word can be scanned by tapping nearby or drawing a box around a speech bubble. Check uncertain OCR against the page before saving it.

### Settings and appearance

Settings are organized into General, Appearance, Reading, Translation & OCR, Offline & data, and About. Choose a palette (Emerald & Gold, Terracotta, Neon Circuit, Amber Orange, Midnight Ocean or Velvet Plum) and System, Light or Dark mode. Choices stay on this device and never recolor original book pages. Library & backups is accessible under Offline & data.

### Supported files

| Format | How it opens |
| --- | --- |
| PDF | Original pages with selectable text or on-device OCR. |
| CBZ or image ZIP | Numbered pages in natural order, including folders. Use JPEG, PNG or WebP for broad compatibility. GIF and AVIF depend on browser support. |
| EPUB | DRM-free books with XHTML chapters. The reader follows the spine, lays out selectable text and displays embedded raster illustrations on separate pages. |
| ZIP with one book | A single PDF, CBZ, EPUB or `.smartbook` backup. Extract multi-book archives first. |

EPUB uses a reading layout with its own page numbers. Publisher styles, scripts, interactive media and complex fixed layouts are not reproduced. Protected archives, ZIP64, RAR/CBR and Microsoft Publisher files are unsupported. Use standard stored or Deflate ZIPs. Individual image entries are limited to 48 MiB and 64 megapixels.

### Privacy and offline reading

- On GitHub Pages, the original file and OCR processing stay in your browser. Online translation sends selections or confirmed page ranges to MyMemory when no local translation is available. You can turn it off in Settings. Provider limits apply.
- Once offline setup finishes, imported books, notes and cached translations remain available on this device. Speech depends on your browser and installed voices. A system voice may need a connection.
- Back up your library before clearing browser data. **Library → Full backup** exports the original book and study data as a private `.smartbook` file. Existing SmartBook packages and single-package ZIPs still work.

## License

First-party Book Worm software is licensed under the [MIT License](LICENSE). Third-party licenses and artwork exclusions are documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Contribute

**Contributors who can improve OCR for comics and manga are especially welcome.** A missed line in a speech bubble or a Japanese word split across columns can change the meaning of an entire scene.

- Help detect small lettering, outlined text and low-contrast dialogue without selecting background art.
- Improve right-to-left column order and join words that wrap across vertical Japanese lines.
- Add a small, shareable test case with the expected text and tap positions. Compare accuracy, memory use and scan time on mobile before and after the change.

Start with [OCR and PDF rendering](app/pdf.mjs), [comic line detection](app/comic-lines.mjs), [Japanese segmentation](app/languages.mjs) or [tap selection](app/hit-test.mjs). Contributions to textbook layouts, speech and accessible review are also welcome.

[Report an issue](https://github.com/hosseinzamaninasab/Book-Worm/issues/new) with your browser, device, language pair, steps and expected result. Please use a small original or public-domain test page. Keep private books, translations, study history and credentials out of issues and commits.

<details>
<summary>Developer guide · build, tests and migration</summary>

### Build and test

Development requires Node.js 22 or newer. The deployed reader runs in a browser.

```sh
npm ci
npm run build
npm test
npm start
```

Open <http://127.0.0.1:8765/SmartBook/> to preview the app. For browser tests, install Playwright’s browsers with `npx playwright install --with-deps` and run `npm run test:browser`. Set `SMARTBOOK_FIXTURE` to a private fixture path for book-specific checks. Use `SMARTBOOK_BROWSERS=chromium,firefox,webkit` to choose the browser engines.

For GitHub Pages, select **GitHub Actions** as the Pages source. Run **Deploy static reader to GitHub Pages** from `main` and enter `PUBLISH`. The same `dist/` build can be served on another HTTPS host.

### Migrate legacy study data

Use Python 3.11 or newer for the migration utility. Run the migration locally with the legacy ZIP or directory. Add `--sqlite` for a study database and `--data-only` for a package that excludes the PDF.

```sh
python3 scripts/migrate.py legacy-directory-or-zip Book-PRIVATE.smartbook
python3 scripts/migrate.py legacy-directory Book-Data-PRIVATE.smartbook \
  --sqlite study.sqlite3 --last-page 8 --data-only
```

If the old cache used a different provider, pass `--cache-provider MODEL BASE_URL`. Use `--allow-partial-sqlite` if you choose to export despite unmatched rows.

[Package format](PACKAGE.md) · [Test coverage](TESTING.md) · [Architecture](ARCHITECTURE.md) · [Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md)


</details>

## فارسی

<p dir="rtl" lang="fa"><strong>Book Worm (بوک ورم)</strong> یک کتاب‌خوان چندزبانه و قابل نصب روی گوشی، تبلت و کامپیوتر است. می‌توانید کتاب‌های درسی، رمان‌ها، مانگا، مانهوا، مانها و کمیک‌ها را در قالب PDF، EPUB، CBZ و ZIP مطالعه کنید.</p>

<h3 dir="rtl" lang="fa">چرا Book Worm؟</h3>
<ul dir="rtl" lang="fa">
<li><strong>نصب روی کامپیوتر بدون فایل نصبی جداگانه:</strong> نسخه وب به شکل PWA در Chrome و Edge قابل نصب است و مثل یک برنامه مستقل با آیکون و پنجره اختصاصی اجرا می‌شود. نصب در سطح حساب کاربر معمولا به دسترسی مدیر نیاز ندارد؛ در سیستم‌های عضو دامنه، سیاست‌های سازمان تعیین‌کننده‌اند.</li>
<li><strong>مطالعه و ترجمه در یک محیط:</strong> واژه یا حباب گفتگو را لمس کنید؛ ترجمه بدون خروج از صفحه نمایش داده می‌شود. برای کمیک و مانهوا امکان انتخاب یک یا دو بار لمس وجود دارد.</li>
<li><strong>OCR محلی و وضوح تصویر:</strong> فایل‌ها روی دستگاه باقی می‌مانند، تصاویر بلند با کیفیت اصلی در بخش‌های قابل مشاهده رندر می‌شوند و امکان اصلاح متن تشخیص داده‌شده وجود دارد.</li>
<li><strong>یک کتابخانه برای همه نوع مطالعه:</strong> از کتاب‌های علمی و رمان تا مانگا، مانهوا و مانها؛ همراه با حالت‌های نمایش اختصاصی، نشانک، موقعیت مطالعه، مرور واژگان و بکاپ قابل انتقال.</li>
<li><strong>شروع آسان و رایگان:</strong> بدون حساب اجباری یا کلید API شخصی، با پشتیبانی از فارسی و رابط راست‌چین. ترجمه آنلاین تابع اتصال اینترنت و محدودیت ارائه‌دهنده است.</li>
</ul>

<h3 dir="rtl" lang="fa">امکانات</h3>
<ul dir="rtl" lang="fa">
<li>حالت مطالعه تک‌صفحه‌ای راست‌به‌چپ برای مانگا، نمایش دوصفحه‌ای برای کمیک و اسکرول عمودی پیوسته برای مانهوا و مانها.</li>
<li>نمایش تصاویر بلند با وضوح بالا، بزرگ‌نمایی، فیلترهای بصری، نشانک و ذخیره محل مطالعه برای هر کتاب.</li>
<li>تشخیص متن (OCR) روی دستگاه، انتخاب واژه یا حباب گفت‌وگو، شنیدن تلفظ، ترجمه و مرور واژه‌های ذخیره‌شده.</li>
<li>پشتیبانی از تشخیص متن فارسی، کره‌ای و چینی ساده و سنتی؛ نوشته‌های تزئینی یا کم‌خوانا ممکن است به اسکن دستی یک ناحیه نیاز داشته باشند.</li>
<li>ترجمه واژه، جمله، پاراگراف یا صفحات انتخابی و خروجی متن دوزبانه و واژه‌های ذخیره‌شده برای Anki.</li>
</ul>

<h3 dir="rtl" lang="fa">نسخه رسمی اندروید</h3>
<p dir="rtl" lang="fa">نسخه مستقل و امضاشده Book Worm برای اندروید با تشخیص متن محلی، ترجمه با یک یا دو بار لمس، حالت تمام‌صفحه، تنظیم اندازه نمایش، تم‌های مختلف و امکان تهیه بکاپ کتاب‌ها منتشر شده است. برای نصب به اندروید ۷ یا بالاتر و Android System WebView نسخه ۱۲۰ یا جدیدتر نیاز دارید. <a href="https://github.com/hosseinzamaninasab/Book-Worm/releases/download/android-v2.3.2/Book-Worm-2.3.2.apk"><strong>دانلود مستقیم APK رسمی ۲.۳.۲</strong></a> | <a href="https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.2">توضیحات انتشار و بررسی اصالت فایل</a>.</p>

<h3 dir="rtl" lang="fa">شروع مطالعه</h3>
<ol dir="rtl" lang="fa">
<li><a href="https://hosseinzamaninasab.github.io/Book-Worm/">نسخه آنلاین Book Worm</a> را باز کنید. ترجمه با لمس متن به‌صورت پیش‌فرض فعال است؛ فقط متن انتخاب‌شده به MyMemory ارسال می‌شود. گزینه ذخیره ترجمه‌ها برای مطالعه آفلاین به‌صورت پیش‌فرض خاموش است و می‌توانید از تنظیمات فعالش کنید.</li>
<li>با گزینه Import book فایل خود را وارد کنید؛ زبان کتاب و زبان مقصد ترجمه (از جمله فارسی) را انتخاب کنید.</li>
<li>برای مانگا، کمیک یا وب‌تون، حالت نمایش مناسب را از تنظیمات انتخاب کنید. با لمس حباب، کارت ترجمه بدون خروج از صفحه باز می‌شود. در تنظیمات می‌توانید یک یا دو بار لمس را انتخاب کنید. حالت Study برای تشخیص و اصلاح دقیق متن نیز همچنان در دسترس است.</li>
<li>برای نصب روی آیفون و آیپد، در Safari از Share → Add to Home Screen استفاده کنید. در اندروید <a href="https://github.com/hosseinzamaninasab/Book-Worm/releases/tag/android-v2.3.2">اپ رسمی</a> را نصب کنید یا برای نسخه وب از منوی نصب مرورگر استفاده کنید.</li>
</ol>

<h3 dir="rtl" lang="fa">حریم خصوصی و مطالعه آفلاین</h3>
<p dir="rtl" lang="fa">فایل اصلی و پردازش OCR در مرورگر باقی می‌مانند. ترجمه آنلاین فقط متن انتخاب‌شده یا محدوده‌ای را که تایید کرده‌اید به MyMemory ارسال می‌کند، اگر ترجمه محلی موجود نباشد. بعد از تکمیل آماده‌سازی آفلاین، کتاب‌ها، یادداشت‌ها و ترجمه‌های ذخیره‌شده بدون اینترنت در دسترس هستند. قبل از پاک کردن داده‌های مرورگر از گزینه Library → Full backup استفاده کنید. فارسی به عنوان زبان کتاب، ترجمه و رابط اصلی برنامه پشتیبانی می‌شود. برای آماده‌سازی ترجمه صفحات در حالت آنلاین و مطالعه بعدی بدون اینترنت، از گزینه آماده‌سازی ترجمه برای مطالعه آفلاین در تنظیمات استفاده کنید. بعضی پیام‌های پیشرفته هنوز انگلیسی هستند.</p>

<p dir="rtl" lang="fa">کد اختصاصی Book Worm با <a href="LICENSE">مجوز MIT</a> منتشر شده است؛ مجوزهای کتابخانه‌ها و فونت‌های جانبی و محدوده مجوز در <a href="THIRD_PARTY_NOTICES.md">ملاحظات مجوز</a> مشخص شده‌اند.</p>

<p dir="rtl" lang="fa">از <a href="https://github.com/hosseinzamaninasab/Book-Worm/issues/new">گزارش باگ</a>، اصلاح زبان‌ها و مشارکت در توسعه متن‌باز استقبال می‌کنیم. لطفاً برای گزارش‌ها از نمونه‌های عمومی یا ساخته‌شده توسط خودتان استفاده کنید و کتاب‌ها، یادداشت‌ها یا اطلاعات خصوصی را منتشر نکنید.</p>

## Deutsch

Book Worm ist ein Reader für PDF, EPUB, CBZ und ZIP für Lehrbücher, Romane und Sachbücher. Auch Comics und Manga lassen sich lesen. Die Erkennung von Sprechblasen und senkrechtem Text wird weiter verbessert.

Wähle beim Import die Buchsprache und die Zielsprache. Tippe auf ein Wort, um es anzuhören oder zu übersetzen. Gespeicherte Wörter und Notizen sind offline verfügbar. Bei standardmäßig aktivierter Online-Übersetzung geht ausgewählter Text an MyMemory, wenn keine lokale Übersetzung vorliegt.

Wir freuen uns über Fehlermeldungen, Sprachkorrekturen und Beiträge zum Code.

## 日本語

Book Worm は PDF、EPUB、CBZ、ZIP に対応した電子書籍リーダーです。マンガやコミックにも対応しており、吹き出しや縦書きの認識は現在も改良中です。

書籍の読み込み時に原文の言語と翻訳先を選びます。縦書きのマンガには「Japanese · Vertical manga」を選んでください。単語をタップすると発音や訳を確認できます。保存した単語やメモはオフラインでも利用できます。オンライン翻訳は初期設定で有効です。端末に訳がない場合に選択したテキストが MyMemory に送信されます。

不具合の報告、翻訳の改善、コードへの貢献を歓迎します。

## Français

[Ouvrir Book Worm](https://hosseinzamaninasab.github.io/Book-Worm/) · Importez un PDF, EPUB, CBZ ou ZIP. Choisissez la langue du livre et la langue de traduction. La reconnaissance du texte fonctionne sur votre appareil. Vérifiez la plage de pages avant de transmettre du texte à MyMemory. Vous pouvez exporter un fichier texte bilingue.

## العربية

<p dir="rtl" lang="ar">افتح كتابًا بصيغة PDF أو EPUB أو CBZ أو ZIP واختر لغة الكتاب ولغة الترجمة. يعمل التعرف على النصوص على جهازك. راجع نطاق الصفحات قبل إرسال النص إلى MyMemory. يمكنك متابعة القراءة أثناء الترجمة وتصدير النص باللغتين.</p>

## Русский

Book Worm — приложение для чтения учебников, художественной и научно-популярной литературы в форматах PDF, EPUB, CBZ и ZIP. Оно поддерживает комиксы и мангу. Мы продолжаем улучшать распознавание текста в репликах и вертикальных надписях.

При импорте книги выберите язык книги и язык перевода. Нажмите на слово, чтобы услышать произношение или увидеть перевод. Сохранённые слова и заметки доступны без интернета. Если онлайн-перевод включён и локального перевода нет, выделенный текст отправляется в MyMemory.

Будем рады сообщениям об ошибках, переводам интерфейса и предложениям по улучшению кода.

## 한국어

Book Worm은 PDF, EPUB, CBZ, ZIP을 읽고 단어를 번역하거나 저장할 수 있는 오프라인 리더입니다. 설정에서 한국어 인터페이스를 선택하고, 책 언어와 번역 언어를 지정하세요. 온라인 번역은 기본적으로 켜져 있으며, 오프라인 저장은 기본적으로 꺼져 있습니다. 선택한 본문만 MyMemory로 전송됩니다. 저장된 번역은 오프라인에서 읽을 수 있습니다.

## 简体中文

Book Worm 支持 PDF、EPUB、CBZ 和 ZIP，适合书籍和漫画阅读。在设置中选择简体中文界面，导入书籍时选择原文和翻译语言。在线翻译默认开启，仅将选中文字发送给 MyMemory；离线保存默认关闭。可以提前准备译文，离线阅读已保存的内容。

## 繁體中文

Book Worm 支援 PDF、EPUB、CBZ 和 ZIP，適用於書籍和漫畫閱讀。請在設定中選擇繁體中文介面，匯入時選擇原文與翻譯語言。線上翻譯預設開啟，僅將選取文字傳送至 MyMemory；離線儲存預設關閉。可預先準備譯文，離線閱讀已儲存的內容。
