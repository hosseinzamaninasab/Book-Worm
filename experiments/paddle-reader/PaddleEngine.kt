package com.paddle.ocr

import android.content.Context
import android.graphics.Bitmap
import android.graphics.PointF
import com.paddle.ocr.util.OpenCVUtils
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.*

/** Preview-only bridge. OCR runs locally on the existing serial Java worker.
 * Paddle returns actual detected line quadrilaterals; word positions use
 * whitespace in the original pixels near proportional word boundaries. */
class PaddleEngine(context: Context) {
    private var ocr: PaddleOCR? = null
    init {
        check(OpenCVUtils.init(context)) { "OpenCV initialization failed" }
        ocr = runBlocking {
            PaddleOCR.create(context, PaddleOCRConfig(detLimitSideLen=480, detLimitType="max",
                detBoxThresh=.5f, detUnclipRatio=1.6f, recBatchSize=6), EngineConfig(numThreads=4))
        }
    }

    private fun interp(a:PointF,b:PointF,t:Float)=PointF(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)
    private fun ordered(raw:List<PointF>):List<PointF> {
        val x=raw.sortedBy{it.x}
        val left=x.take(2).sortedBy{it.y}; val right=x.takeLast(2).sortedBy{it.y}
        return listOf(left[0],right[0],right[1],left[1])
    }
    private fun wordFractions(bitmap:Bitmap,q:List<PointF>,tokens:List<String>):FloatArray {
        if(tokens.size<2)return floatArrayOf(0f,1f)
        // Sample image ink along the line rather than using fixed-width words.
        // On uncertain segmentation, proportional boundaries are only a
        // spatial hit-test approximation; recognized text is never changed.
        val w=max(hypot(q[1].x-q[0].x,q[1].y-q[0].y),hypot(q[2].x-q[3].x,q[2].y-q[3].y)).roundToInt().coerceIn(2,1200)
        val h=max(hypot(q[3].x-q[0].x,q[3].y-q[0].y),hypot(q[2].x-q[1].x,q[2].y-q[1].y)).roundToInt().coerceIn(2,80)
        val projection=IntArray(w)
        for(i in 0 until w){
            val t=(i+.5f)/w
            val top=interp(q[0],q[1],t); val bottom=interp(q[3],q[2],t)
            for(j in 0 until h){
                val p=interp(top,bottom,(j+.5f)/h)
                val c=bitmap.getPixel(p.x.roundToInt().coerceIn(0,bitmap.width-1),p.y.roundToInt().coerceIn(0,bitmap.height-1))
                if(((c shr 16 and 255)*3+(c shr 8 and 255)*6+(c and 255))/10<120) projection[i]++
            }
        }
        // Prefer whitespace gaps around the expected split, maintaining strictly
        // increasing boundaries and enough space for every recognized token.
        val gaps=mutableListOf<Pair<Int,Int>>()
        var start=-1
        for(i in 0..w){
            val blank=i<w&&projection[i]<=max(0,h/24)
            if(blank&&start<0)start=i
            if(!blank&&start>=0){if(start>0&&i<w)gaps.add(Pair((start+i)/2,i-start));start=-1}
        }
        val count=tokens.sumOf{it.length}+tokens.size-1
        val out=FloatArray(tokens.size+1);out[0]=0f;out[tokens.size]=1f
        var chars=0;var prior=0f
        for(k in 1 until tokens.size){
            chars+=tokens[k-1].length
            val expected=(chars+.5f)/count*w
            val lower=prior*w+max(1f,w*.015f); val upper=w-max(1f,w*.015f)*(tokens.size-k)
            val chosen=gaps.filter{it.first>=lower&&it.first<=upper&&abs(it.first-expected)<=w*.16f}
                .minByOrNull{abs(it.first-expected)-min(it.second,w/10)*.6f}?.first?.toFloat()
                ?:expected
            out[k]=(chosen/w).coerceIn(prior,1f)
            if(out[k]<=prior||out[k]>=1f)out[k]=prior+(1f-prior)/(tokens.size-k+1)
            prior=out[k];chars++
        }
        return out
    }

    fun recognize(bitmap:Bitmap, detSide:Int):JSONArray {
        val result=runBlocking{checkNotNull(ocr).recognize(bitmap, detSide.coerceIn(480,704))}
        val out=JSONArray()
        for((lineId,line) in result.results.withIndex()){
            val tokens=line.text.trim().split(Regex("\\s+")).filter{it.isNotBlank()}
            if(tokens.isEmpty())continue
            val q=ordered(line.box.points)
            val cuts=wordFractions(bitmap,q,tokens)
            for((i,token) in tokens.withIndex()){
                val a=cuts[i];val b=cuts[i+1]
                val corners=listOf(interp(q[0],q[1],a),interp(q[0],q[1],b),interp(q[3],q[2],b),interp(q[3],q[2],a))
                val x0=floor(corners.minOf{it.x}).toInt().coerceIn(0,bitmap.width-1)
                val y0=floor(corners.minOf{it.y}).toInt().coerceIn(0,bitmap.height-1)
                val x1=ceil(corners.maxOf{it.x}).toInt().coerceIn(x0+1,bitmap.width)
                val y1=ceil(corners.maxOf{it.y}).toInt().coerceIn(y0+1,bitmap.height)
                out.put(JSONObject().put("lineId",lineId).put("text",token).put("confidence",(line.confidence*100f).coerceIn(0f,100f).toDouble())
                    .put("x0",x0).put("y0",y0).put("x1",x1).put("y1",y1))
            }
        }
        return out
    }
    fun close(){runBlocking{ocr?.release()};ocr=null}
}
