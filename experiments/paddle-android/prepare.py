"""Build tree for isolated Android OCR benchmark, only pinned public dependencies."""
import gzip, hashlib, io, pathlib, shutil, subprocess, sys, tarfile, urllib.request
root=pathlib.Path(__file__).resolve().parents[2]
src=pathlib.Path(__file__).resolve().parent
target=pathlib.Path(sys.argv[1]).resolve(); target.mkdir(parents=True,exist_ok=True)
if any(target.iterdir()): raise SystemExit("Use an empty build directory")
checkout=target/'upstream'
subprocess.run(['git','init','-q',str(checkout)],check=True)
subprocess.run(['git','-C',str(checkout),'remote','add','origin','https://github.com/PaddlePaddle/PaddleOCR.git'],check=True)
subprocess.run(['git','-C',str(checkout),'fetch','--depth','1','--filter=blob:none','origin','5cf92330404ea5860077b488557bdce2268e980e'],check=True)
subprocess.run(['git','-C',str(checkout),'sparse-checkout','set','deploy/ppocr-android'],check=True)
subprocess.run(['git','-C',str(checkout),'checkout','--detach','FETCH_HEAD'],check=True)
project=target/'project'
shutil.copytree(checkout/'deploy/ppocr-android',project,ignore=shutil.ignore_patterns('app','.gradle','build'))
shutil.copytree(src/'app',project/'app')
# Use the official OpenCV Maven artifact, not the aging unofficial QuickBird AAR.
catalog=project/'gradle/libs.versions.toml'
catalog.write_text(catalog.read_text().replace('opencv = "4.5.3"','opencv = "4.12.0"').replace('group = "com.quickbirdstudios", name = "opencv"','group = "org.opencv", name = "opencv"'))
# Keep the upstream loader but surface its true linker failure instead of
# collapsing every UnsatisfiedLinkError into a Boolean.
loader=project/'ppocr-sdk/src/main/java/com/paddle/ocr/util/OpenCVUtils.kt'
loader.write_text(loader.read_text().replace('Log.e("OpenCVUtils", "Failed to initialize OpenCV: ${e.message}")','throw e'))
settings=project/'settings.gradle.kts'
settings.write_text('''pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement {
  repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
  repositories { google(); mavenCentral(); maven { url = uri("https://jitpack.io"); content { includeGroup("cz.adaptech.tesseract4android") } } }
}
rootProject.name = "BookWormOcrLab"
include(":app",":ppocr-sdk")
''')
base='https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/'
for name,kind,sha in [('PP-OCRv6_small_det','det','d218f6fbf0f1c23d2161bd6ac7f5eaa6104fa89955c09290497e31008e2618e4'),('PP-OCRv6_small_rec','rec','d267ab077a44a0eedb1ea8f8c542d263f211de8e9d7a029bf9fcfff7e5a88fb1')]:
    with urllib.request.urlopen(base+name+'_onnx_infer.tar',timeout=120) as conn: data=conn.read()
    assert hashlib.sha256(data).hexdigest()==sha,name
    dest=project/'ppocr-sdk/src/main/assets/models'/kind; dest.mkdir(parents=True,exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        for filename in ['inference.onnx']+(['inference.yml'] if kind=='rec' else []):
            members=[m for m in tar.getmembers() if m.isfile() and pathlib.PurePosixPath(m.name).name==filename]
            assert len(members)==1,(name,filename)
            (dest/filename).write_bytes(tar.extractfile(members[0]).read())
assets=project/'app/src/main/assets';assets.mkdir(parents=True,exist_ok=True)
(assets/'eng.traineddata').write_bytes(gzip.decompress((root/'app/vendor/eng.traineddata.gz').read_bytes()))
notices=assets/'notices';notices.mkdir(exist_ok=True)
for path in [root/'app/vendor/LICENSE-tessdata-fast',root/'THIRD_PARTY_NOTICES.md']:
    if path.exists(): shutil.copy2(path,notices/path.name)
# Retrieve the upstream LICENSE at the immutable selected commit (not the whole repository).
with urllib.request.urlopen('https://raw.githubusercontent.com/PaddlePaddle/PaddleOCR/5cf92330404ea5860077b488557bdce2268e980e/LICENSE',timeout=60) as conn:
    (notices/'LICENSE-PaddleOCR').write_bytes(conn.read())
print(project)
