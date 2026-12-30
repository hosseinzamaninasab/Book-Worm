# Book Worm PaddleOCR preview
Separate package `io.github.hosseinzamaninasab.bookworm.paddlepreview` and visible name "Book Worm Paddle Beta". Uses PP-OCRv6 Small (native ONNX, four threads, 480px detection) for tapped English comic balloons, including local boundary repair and cached partial-bubble replacement. Word coordinates use line geometry and pixel whitespace, with a proportional fallback for uncertain word boundaries. No OCR image is uploaded; translation networking remains the existing feature. Other source languages and unsuccessful native OCR use existing WASM OCR; the quick card Original view identifies Paddle or Tesseract fallback. Native model detection is not a guarantee of correct dialogue; inspect actual originals. Android 8+ only for this preview. Build with `npm ci && npm run android:debug`; pinned official SDK and models fetched by Python (requires Git and verified source access). Do not merge this branch or sign/publish it as official.

## Dependencies
- PaddleOCR PP-OCRv6 Small SDK and model assets: Apache-2.0, source pinned at 5cf92330404ea5860077b488557bdce2268e980e.
- OpenCV 4.12.0: Apache-2.0; ONNX Runtime 1.21.1: MIT.
- Upstream source and verified model archives are obtained by scripts/prepare-paddle-android.py. Licenses are included under assets/notices. The ordinary Tesseract WASM language models remain for non-English reading and fallback.
