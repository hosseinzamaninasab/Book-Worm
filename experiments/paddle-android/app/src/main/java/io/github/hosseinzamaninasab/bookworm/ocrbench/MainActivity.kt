package io.github.hosseinzamaninasab.bookworm.ocrbench

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Debug
import android.os.SystemClock
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import com.googlecode.tesseract.android.TessBaseAPI
import com.paddle.ocr.EngineConfig
import com.paddle.ocr.PaddleOCR
import com.paddle.ocr.PaddleOCRConfig
import com.paddle.ocr.util.OpenCVUtils
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger
import kotlin.concurrent.thread
import kotlin.math.max
import kotlin.math.roundToInt

private const val PACKAGE = "io.github.hosseinzamaninasab.bookworm.ocrbench"
private fun Activity.column(): LinearLayout {
    val root = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        val p = (20 * resources.displayMetrics.density).roundToInt()
        setPadding(p,p,p,p)
    }
    setContentView(ScrollView(this).apply { addView(root) })
    return root
}
private fun LinearLayout.label(value: String, size: Float = 16f): TextView =
    TextView(context).apply { text = value; textSize = size; setPadding(0,8,0,8); setTextIsSelectable(true); this@label.addView(this) }
private fun LinearLayout.button(value: String, action: () -> Unit): Button =
    Button(context).apply { text = value; setOnClickListener { action() }; this@button.addView(this, ViewGroup.LayoutParams(-1,-2)) }

class MainActivity : Activity() {
    private lateinit var result: TextView
    private var selected: Uri? = null
    private var sequential = false
    private var controls = mutableListOf<Button>()
    private fun enable(value:Boolean) { controls.forEach { it.isEnabled=value } }
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val root = column()
        root.label("Book Worm | OCR Lab", 27f)
        root.label("Experimental, offline benchmark. Compares OCR engines on identical isolated text images; does not change your Book Worm installation.")
        controls += root.button("Run both · 8 included test balloons") { selected=null; startPair() }
        controls += root.button("Choose a cropped image and compare") {
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).apply { addCategory(Intent.CATEGORY_OPENABLE); type="image/*"; addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION) }, 10)
        }
        controls += root.button("Copy last measurements") {
            val report = listOf("tess","paddle").mapNotNull { name -> File(filesDir,"bench-${name}.json").takeIf{it.isFile}?.readText() }.joinToString("\n\n")
            (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("OCR Lab results",report))
        }
        result = root.label("Ready. Keep the screen on while testing.")
        if (intent.getBooleanExtra("run_both",false) && state==null && (applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE)!=0) startPair()
    }
    private fun startPair() {
        File(filesDir,"bench-tess.json").delete(); File(filesDir,"bench-paddle.json").delete()
        sequential=true; enable(false); launch(TessActivity::class.java,11)
    }
    private fun launch(cls: Class<*>, request: Int) {
        result.text="Starting ${if(request==11)"Tesseract" else "PaddleOCR"}…"
        startActivityForResult(Intent(this,cls).apply {
            selected?.let { data=it; addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION) }
        },request)
    }
    override fun onActivityResult(request:Int, code:Int, data:Intent?) {
        super.onActivityResult(request,code,data)
        when(request) {
            10 -> if(code==RESULT_OK && data?.data!=null) { selected=data.data; startPair() }
            11 -> if(sequential && code==RESULT_OK) launch(PaddleActivity::class.java,12) else { sequential=false; enable(true); showResults() }
            12 -> { sequential=false; enable(true); showResults() }
        }
    }
    private fun showResults() {
        val reports=listOf("tess","paddle").mapNotNull { name -> File(filesDir,"bench-${name}.json").takeIf{it.isFile}?.readText() }
        result.text = if(reports.isEmpty()) "No result. Run again." else reports.joinToString("\n\n"){ s ->
            val j=JSONObject(s)
            if(j.has("error")) "${j.optString("engine")}: ${j.optString("error")}" else
            "${j.getString("engine")}\nMedian: ${j.getLong("medianMs")} ms · P90: ${j.getLong("p90Ms")} ms\nPeak app process PSS: ${j.getInt("peakPssKiB")/1024} MiB\nStart: ${j.getLong("coldMs")} ms\nWord accuracy: ${if(j.isNull("wordAccuracy"))"not scored (custom image)" else j.getDouble("wordAccuracy").toString()+"%"}"
        }
    }
}

private data class Sample(val bitmap:Bitmap,val expected:String?)
private fun Activity.samples(uri:Uri?): List<Sample> {
    if(uri!=null) {
        val bounds=BitmapFactory.Options().apply { inJustDecodeBounds=true }
        contentResolver.openInputStream(uri)!!.use { BitmapFactory.decodeStream(it,null,bounds) }
        require(bounds.outWidth>0&&bounds.outHeight>0) { "Invalid image" }
        var factor=1
        while(max(bounds.outWidth,bounds.outHeight)/factor>1600) factor*=2
        val options=BitmapFactory.Options().apply { inSampleSize=factor; inPreferredConfig=Bitmap.Config.ARGB_8888 }
        val bitmap=contentResolver.openInputStream(uri)!!.use { BitmapFactory.decodeStream(it,null,options) } ?: error("Cannot read image")
        return listOf(Sample(bitmap,null))
    }
    val lines=listOf(
        listOf("CHECK THE","ENTIRE MESSAGE","BEFORE LEAVING."),
        listOf("DID YOU SEE","THE SMALL SIGN?","IT SAYS 010","NOT THE WORD DID."),
        listOf("WE SHOULD","CHECK EVERY","LINE BEFORE","WE LEAVE.","THE WHOLE","MESSAGE","HAS TO BE","READ FROM","TOP TO","BOTTOM."),
        listOf("FOLLOW THE","TRAIL THROUGH","THE FOREST.","THE MAP","WAS HIDDEN","UNDER A ROCK.","DO NOT","LOSE IT.","STAY CLOSE.","WE CAN","FIND THE WAY."),
        listOf("THE QUICK BROWN","FOX JUMPS OVER","THE LAZY DOG.","CAN YOU READ","THE FINAL LINE?"),
        listOf("IT IS NEVER","TOO LATE TO","CHANGE YOUR MIND.","READ IT AGAIN."),
        listOf("I HAVE SEEN","A THOUSAND STARS","BUT THE MOON","IS STILL BRIGHT.","LET US WALK","TOWARD HOME."),
        listOf("CAN YOU","RECOGNIZE","EVERY WORD","IN THIS","NARROW","BALLOON?","THIS IS","THE LAST","LINE.")
    )
    return lines.mapIndexed { i, rows ->
        val p=Paint(Paint.ANTI_ALIAS_FLAG).apply { color=Color.BLACK; textSize=if(i==7)34f else 42f; textAlign=Paint.Align.CENTER; typeface=Typeface.create(if(i%2==0)"sans-serif-condensed" else "sans-serif",if(i%3==0)Typeface.BOLD_ITALIC else Typeface.BOLD) }
        val width=max(280,(rows.maxOf{p.measureText(it)}+52).toInt())
        val height=rows.size*57+44
        val b=Bitmap.createBitmap(width,height,Bitmap.Config.ARGB_8888)
        Canvas(b).apply {
            drawColor(Color.WHITE)
            rows.forEachIndexed { index, text -> drawText(text,width/2f,43f+index*57f,p) }
        }
        Sample(b,rows.joinToString(" "))
    }
}
private fun words(value:String)=Regex("[a-z0-9]+").findAll(value.lowercase().replace("'","")).map{it.value}.toList()
private fun distance(a:List<String>,b:List<String>):Int {
    var prev=IntArray(b.size+1){it}
    a.forEachIndexed { i,x ->
        val next=IntArray(b.size+1);next[0]=i+1
        b.forEachIndexed { j,y -> next[j+1]=minOf(next[j]+1,prev[j+1]+1,prev[j]+if(x==y)0 else 1) }
        prev=next
    };return prev.last()
}
private fun pss():Int = Debug.MemoryInfo().also { Debug.getMemoryInfo(it) }.totalPss

abstract class BenchActivity : Activity() {
    abstract val engine: String
    abstract val key: String
    private lateinit var status:TextView
    override fun onCreate(state:Bundle?) {
        super.onCreate(state)
        window.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        status=column().label("Running ${engine}…",22f)
        thread(name="ocr-benchmark") {
            val result=try { runBlocking { benchmark() } } catch(t:Throwable) {
                JSONObject().put("engine",engine).put("error", t.javaClass.simpleName + ": " + (t.message?:"failed"))
            }
            File(filesDir,"bench-${key}.json").writeText(result.toString(2))
            android.util.Log.i("BW_OCR_BENCH",result.toString())
            runOnUiThread { setResult(RESULT_OK); finish() }
        }
    }
    abstract suspend fun prepare()
    abstract suspend fun recognize(bitmap:Bitmap): String
    abstract suspend fun release()
    private suspend fun benchmark():JSONObject {
        val cases=samples(intent.data)
        val base=pss()
        val peak=AtomicInteger(base)
        val running=AtomicBoolean(true)
        val sampler=thread(name="pss-sampler") {
            while(running.get()){
                try { peak.updateAndGet{old->max(old,pss())} ; Thread.sleep(100) } catch(_:InterruptedException){break}
            }
        }
        val times=mutableListOf<Long>();val measured=JSONArray();var errors=0;var total=0
        try {
            val start=SystemClock.elapsedRealtime();prepare()
            val cold=SystemClock.elapsedRealtime()-start
            // Equal warm-up and measured repetitions. The custom image stays local;
            // the report contains numeric timings and aggregate counts, no OCR text.
            repeat(2){ recognize(cases.first().bitmap) }
            val repeats=if(cases.size==1)8 else 2
            repeat(repeats){ rep ->
                cases.forEachIndexed{ i,s ->
                    val t=SystemClock.elapsedRealtime();val read=recognize(s.bitmap);val elapsed=SystemClock.elapsedRealtime()-t
                    times.add(elapsed)
                    if(rep==0&&s.expected!=null){val ref=words(s.expected);total+=ref.size;errors+=distance(ref,words(read))}
                    measured.put(JSONObject().put("sample",i).put("repeat",rep).put("ms",elapsed))
                }
            }
            peak.updateAndGet{old->max(old,pss())}
            val sorted=times.sorted()
            val median=if(sorted.size%2==1)sorted[sorted.size/2] else (sorted[sorted.size/2-1]+sorted[sorted.size/2])/2
            val p90=sorted[(kotlin.math.ceil(sorted.size*.9).toInt()-1).coerceIn(0,sorted.lastIndex)]
            return JSONObject().put("engine",engine).put("device",Build.MANUFACTURER+" "+Build.MODEL)
                .put("sdk",Build.VERSION.SDK_INT).put("abi",Build.SUPPORTED_ABIS.firstOrNull())
                .put("sampleCount",cases.size).put("measurements",times.size).put("coldMs",cold)
                .put("medianMs",median).put("p90Ms",p90).put("baselinePssKiB",base)
                .put("peakPssKiB",peak.get()).put("referenceWords",total).put("wordErrors",errors)
                .put("wordAccuracy",if(total==0)JSONObject.NULL else (10000.0*(1.0-errors.toDouble()/total)).roundToInt()/100.0)
                .put("timings",measured)
        } finally {
            running.set(false);sampler.interrupt();sampler.join()
            try { release() } finally { cases.forEach{it.bitmap.recycle()} }
        }
    }
}
class TessActivity:BenchActivity() {
    override val engine="Tesseract4Android 4.9.0 (Book Worm baseline)"
    override val key="tess"
    private var tess:TessBaseAPI?=null
    override suspend fun prepare() {
        val root=File(filesDir,"tess-lab")
        val dir=File(root,"tessdata").apply{mkdirs()}
        val model=File(dir,"eng.traineddata")
        if(!model.isFile){assets.open("eng.traineddata").use{input->model.outputStream().use{output->input.copyTo(output)}}}
        tess=TessBaseAPI().also{check(it.init(root.absolutePath,"eng",TessBaseAPI.OEM_LSTM_ONLY));it.setPageSegMode(6)}
    }
    override suspend fun recognize(bitmap:Bitmap):String {
        val t=checkNotNull(tess)
        t.setImage(bitmap)
        return try{t.getUTF8Text()?:""}finally{t.clear()}
    }
    override suspend fun release(){tess?.recycle();tess=null}
}
class PaddleActivity:BenchActivity() {
    override val engine="PaddleOCR PP-OCRv6 Small, native ONNX (4 threads, 480px)"
    override val key="paddle"
    private var paddle:PaddleOCR?=null
    override suspend fun prepare(){
        check(OpenCVUtils.init(this)){"OpenCV initialization failed"}
        paddle=PaddleOCR.create(this,PaddleOCRConfig(detLimitSideLen=480,detLimitType="max",detBoxThresh=.5f,detUnclipRatio=1.6f,recBatchSize=6),EngineConfig(numThreads=4))
    }
    override suspend fun recognize(bitmap:Bitmap):String =
        checkNotNull(paddle).recognize(bitmap).results.joinToString(" "){it.text}
    override suspend fun release(){paddle?.release();paddle=null}
}
