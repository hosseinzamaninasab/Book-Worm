"""Generate preview-only Android SDK from immutable, verified public files."""
import hashlib,io,pathlib,shutil,subprocess,tarfile,tempfile,urllib.request
root=pathlib.Path(__file__).resolve().parents[1]
target=root/'android/ppocr-sdk'
if target.exists():
    if (target/'.prepared-paddle-v6').is_file():
        print("Pinned Paddle SDK already prepared; use a clean checkout to refresh.")
        raise SystemExit(0)
    raise SystemExit("Partial SDK exists; use a clean checkout.")
with tempfile.TemporaryDirectory() as tmp:
    source=pathlib.Path(tmp)
    subprocess.run(['git','init','-q',str(source)],check=True)
    subprocess.run(['git','-C',str(source),'remote','add','origin','https://github.com/PaddlePaddle/PaddleOCR.git'],check=True)
    subprocess.run(['git','-C',str(source),'fetch','--depth','1','--filter=blob:none','origin','5cf92330404ea5860077b488557bdce2268e980e'],check=True)
    subprocess.run(['git','-C',str(source),'sparse-checkout','set','deploy/ppocr-android'],check=True)
    subprocess.run(['git','-C',str(source),'checkout','--detach','FETCH_HEAD'],check=True)
    shutil.copytree(source/'deploy/ppocr-android/ppocr-sdk',target,ignore=shutil.ignore_patterns('build','.gradle','src/test'))
(target/'build.gradle.kts').unlink()
(target/'build.gradle').write_text("""apply plugin: 'com.android.library'
apply plugin: 'org.jetbrains.kotlin.android'
android {
    namespace 'com.paddle.ocr'
    compileSdk 36
    defaultConfig { minSdk 26 }
    compileOptions { sourceCompatibility JavaVersion.VERSION_17; targetCompatibility JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = '17' }
}
dependencies {
    implementation 'com.microsoft.onnxruntime:onnxruntime-android:1.21.1'
    implementation 'org.opencv:opencv:4.12.0'
    implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0'
    implementation 'androidx.core:core-ktx:1.15.0'
}
""")
java=target/'src/main/java/com/paddle/ocr'
# Allow a bounded higher-resolution detection pass without allocating a second
# OCR engine/session. Assert upstream signatures so a changed SDK fails closed.
def replace_once(path,old,new):
    value=path.read_text(); assert value.count(old)==1,(path,old); path.write_text(value.replace(old,new,1))
engine=java/'engine/OCREngine.kt'
replace_once(engine,'fun run(bitmap: Bitmap): OCREngineResult {','fun run(bitmap: Bitmap, detSide: Int? = null): OCREngineResult {')
replace_once(engine,'val srcMat = BitmapUtils.bitmapToBGRMat(bitmap)\n        return runWithOwnedMat(srcMat)','val srcMat = BitmapUtils.bitmapToBGRMat(bitmap)\n        return runWithOwnedMat(srcMat, detSide)')
replace_once(engine,'private fun runWithOwnedMat(srcMat: org.opencv.core.Mat): OCREngineResult {','private fun runWithOwnedMat(srcMat: org.opencv.core.Mat, detSide: Int? = null): OCREngineResult {')
replace_once(engine,'            run(srcMat)\n','            run(srcMat, detSide)\n')
replace_once(engine,'private fun run(srcMat: org.opencv.core.Mat): OCREngineResult {','private fun run(srcMat: org.opencv.core.Mat, detSide: Int? = null): OCREngineResult {')
replace_once(engine,'detectionEngine.detect(srcMat)','detectionEngine.detect(srcMat, detSide)')
det=java/'engine/DetectionEngine.kt'
replace_once(det,'fun detect(src: Mat): DetectionResult {','fun detect(src: Mat, detSide: Int? = null): DetectionResult {')
replace_once(det,'                src,\n                config.detLimitSideLen,','                src,\n                detSide ?: config.detLimitSideLen,')
api=java/'PaddleOCR.kt'
replace_once(api,'suspend fun recognize(bitmap: Bitmap): OCRRunResult {','suspend fun recognize(bitmap: Bitmap, detSide: Int? = null): OCRRunResult {')
replace_once(api,'engine.run(bitmap)','engine.run(bitmap, detSide)')
shutil.copy2(root/'experiments/paddle-reader/PaddleEngine.kt',java/'PaddleEngine.kt')
loader=java/'util/OpenCVUtils.kt'
loader.write_text(loader.read_text().replace('Log.e("OpenCVUtils", "Failed to initialize OpenCV: ${e.message}")','throw e'))
base='https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/'
for name,kind,sha in [('PP-OCRv6_small_det','det','d218f6fbf0f1c23d2161bd6ac7f5eaa6104fa89955c09290497e31008e2618e4'),('PP-OCRv6_small_rec','rec','d267ab077a44a0eedb1ea8f8c542d263f211de8e9d7a029bf9fcfff7e5a88fb1')]:
    with urllib.request.urlopen(base+name+'_onnx_infer.tar',timeout=120) as conn: data=conn.read()
    assert hashlib.sha256(data).hexdigest()==sha,name
    dest=target/'src/main/assets/models'/kind;dest.mkdir(parents=True,exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        for filename in ['inference.onnx']+(['inference.yml'] if kind=='rec' else []):
            members=[m for m in tar.getmembers() if m.isfile() and pathlib.PurePosixPath(m.name).name==filename]
            assert len(members)==1,(name,filename)
            (dest/filename).write_bytes(tar.extractfile(members[0]).read())
notice=target/'src/main/assets/notices';notice.mkdir(parents=True,exist_ok=True)
with urllib.request.urlopen('https://raw.githubusercontent.com/PaddlePaddle/PaddleOCR/5cf92330404ea5860077b488557bdce2268e980e/LICENSE',timeout=60) as conn:
    (notice/'LICENSE-PaddleOCR').write_bytes(conn.read())
for name,url in [('LICENSE-OpenCV','https://raw.githubusercontent.com/opencv/opencv/4.12.0/LICENSE'),('LICENSE-ONNX-Runtime','https://raw.githubusercontent.com/microsoft/onnxruntime/v1.21.1/LICENSE')]:
    with urllib.request.urlopen(url,timeout=60) as conn: (notice/name).write_bytes(conn.read())
(target/'.prepared-paddle-v6').write_text('5cf92330404ea5860077b488557bdce2268e980e\n')
print("PaddleOCR v6 Small, pinned native SDK and models prepared.")
