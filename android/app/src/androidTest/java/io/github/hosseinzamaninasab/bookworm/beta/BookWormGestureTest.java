package io.github.hosseinzamaninasab.bookworm.beta;

import android.os.SystemClock;
import android.view.InputDevice;
import android.view.MotionEvent;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONArray;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

/** Android OS-level touch injection through the real packaged WebView. The
 * original synthetic PDF has prepared local OCR so no internet is required. */
@RunWith(AndroidJUnit4.class)
public class BookWormGestureTest {
    private float correctionX=0, correctionY=0;
    private double intendedX=0, intendedY=0, pixelsPerCss=1;
    private String evaluate(ActivityScenario<MainActivity> scenario,String script) throws Exception {
        CountDownLatch done=new CountDownLatch(1);
        AtomicReference<String> result=new AtomicReference<>();
        scenario.onActivity(a->a.getBridge().getWebView().evaluateJavascript(script,value->{result.set(value);done.countDown();}));
        assertTrue("WebView evaluation timed out",done.await(10,TimeUnit.SECONDS));
        return result.get();
    }
    private void waitTrue(ActivityScenario<MainActivity> scenario,String condition) throws Exception {
        long end=SystemClock.elapsedRealtime()+30000;
        while(SystemClock.elapsedRealtime()<end){if("true".equals(evaluate(scenario,condition)))return;SystemClock.sleep(120);}
        fail("Condition failed: "+condition+" fixture="+evaluate(scenario,"JSON.stringify({error:window.__bwGestureError,zoom:visualViewport.scale,card:document.querySelector('#quick-translation')?.hidden,original:document.querySelector('.quick-original p')?.textContent,term:document.querySelector('#term')?.textContent,geo:window.__bwGestureGeometry?.(),events:window.__bwGestureEvents})"));
    }
    private float[] coordinates(ActivityScenario<MainActivity> scenario,String selector,double rx,double ry) throws Exception {
        JSONArray point=new JSONArray(evaluate(scenario,"(()=>{const root=document.querySelector('"+selector+"'),r=root.getBoundingClientRect(),x=r.left+r.width*"+rx+",y=r.top+r.height*"+ry+",hit=document.elementFromPoint(x,y);return [x,y,innerWidth,Boolean(hit&&(hit===root||root.contains(hit))),hit?.id||hit?.className||'',innerHeight,document.querySelector('#scroll').scrollTop]})()"));
        assertTrue("Physical target must be visible and in the intended reader: "+selector+" "+point,point.getBoolean(3));
        int[] loc=new int[2];float[] scale={1};
        scenario.onActivity(a->{a.getBridge().getWebView().getLocationOnScreen(loc);scale[0]=(float)(a.getBridge().getWebView().getWidth()/point.optDouble(2,1));});
        intendedX=point.getDouble(0);intendedY=point.getDouble(1);pixelsPerCss=scale[0];
        return new float[]{loc[0]+(float)intendedX*scale[0]+correctionX,loc[1]+(float)intendedY*scale[0]+correctionY};
    }
    private void physicalTap(float[] xy,long hold) {
        long down=SystemClock.uptimeMillis();
        MotionEvent start=MotionEvent.obtain(down,down,MotionEvent.ACTION_DOWN,xy[0],xy[1],0);
        start.setSource(InputDevice.SOURCE_TOUCHSCREEN);InstrumentationRegistry.getInstrumentation().sendPointerSync(start);start.recycle();
        SystemClock.sleep(hold);
        MotionEvent finish=MotionEvent.obtain(down,SystemClock.uptimeMillis(),MotionEvent.ACTION_UP,xy[0],xy[1],0);
        finish.setSource(InputDevice.SOURCE_TOUCHSCREEN);InstrumentationRegistry.getInstrumentation().sendPointerSync(finish);finish.recycle();
        SystemClock.sleep(45);
    }
    // Android edge-to-edge WebView coordinates can include the status inset
    // twice when mapping CSS to screen pixels. Measure against actual OS
    // touch delivery, not a smaller hit tolerance or a synthetic DOM click.
    private void calibrateBlankTouch(ActivityScenario<MainActivity> scenario,String selector) throws Exception {
        correctionX=correctionY=0;
        float[] probe=coordinates(scenario,selector,.04,90.0/4500.0);
        evaluate(scenario,"window.__bwGestureEvents=[]");
        physicalTap(probe,40);
        waitTrue(scenario,"window.__bwGestureEvents.some(e=>e.type==='touchstart')");
        JSONArray observed=new JSONArray(evaluate(scenario,"(()=>{const e=window.__bwGestureEvents.find(e=>e.type==='touchstart');return [e.x,e.y]})()"));
        correctionX=(float)((intendedX-observed.getDouble(0))*pixelsPerCss);
        correctionY=(float)((intendedY-observed.getDouble(1))*pixelsPerCss);
        android.util.Log.i("BookWormGestures","Study coordinate calibration physical px: "+correctionX+","+correctionY);
        SystemClock.sleep(550);
        probe=coordinates(scenario,selector,.04,90.0/4500.0);
        evaluate(scenario,"window.__bwGestureEvents=[]");
        physicalTap(probe,40);
        waitTrue(scenario,"window.__bwGestureEvents.some(e=>e.type==='touchstart')");
        observed=new JSONArray(evaluate(scenario,"(()=>{const e=window.__bwGestureEvents.find(e=>e.type==='touchstart');return [e.x,e.y]})()"));
        assertTrue("Calibrated OS touch must reach the intended CSS point",Math.hypot(intendedX-observed.getDouble(0),intendedY-observed.getDouble(1))<5);
        SystemClock.sleep(550);
    }
    private void pair(float[] xy){physicalTap(xy,40);SystemClock.sleep(70);physicalTap(xy,40);}
    private void selectMode(ActivityScenario<MainActivity> scenario,String mode) throws Exception {
        evaluate(scenario,"(()=>{const el=document.querySelector('#native-translate-tap');el.value='"+mode+"';el.dispatchEvent(new Event('change',{bubbles:true}));window.__bwGestureMode=false;(async()=>{const {get}=await import(new URL('./storage.mjs',location.href).href);for(let i=0;i<30;i++){if((await get('prefs','nativeComicTapGesture'))?.value==='"+mode+"'){window.__bwGestureMode=true;return;}await new Promise(r=>setTimeout(r,50));}})();return true;})()");
        waitTrue(scenario,"window.__bwGestureMode===true");
    }
    private void stableBlank(ActivityScenario<MainActivity> scenario,String selector) throws Exception {
        evaluate(scenario,"window.__bwGestureBefore=JSON.stringify({scale:visualViewport.scale,width:document.querySelector('"+selector+"').getBoundingClientRect().width,immersive:document.documentElement.classList.contains('comic-immersive')})");
        pair(coordinates(scenario,selector,.04,90.0/4500.0));SystemClock.sleep(550);
        assertEquals("Blank double tap must not zoom or enter fullscreen","true",evaluate(scenario,"window.__bwGestureBefore===JSON.stringify({scale:visualViewport.scale,width:document.querySelector('"+selector+"').getBoundingClientRect().width,immersive:document.documentElement.classList.contains('comic-immersive')})"));
    }
    @Test public void actualAndroidSingleAndDoubleTapInComicAndStudy() throws Exception {
        try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)){
            waitTrue(scenario,"Boolean(document.documentElement.dataset.nativeAndroid==='true' && document.querySelector('#translation-setup')?.dataset.configured==='true')");
            String script;
            try(java.io.InputStream in=InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("gesture-smoke.js")){
                java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();byte[] bytes=new byte[8192];int count;
                while((count=in.read(bytes))!=-1)out.write(bytes,0,count);script=out.toString("UTF-8");
            }
            evaluate(scenario,script);
            waitTrue(scenario,"document.querySelector('#import-language').open");
            evaluate(scenario,"document.querySelector('#source-language').value='en-comic';document.querySelector('#import-layout').value='webtoon';document.querySelector('#import-target').value='en';true");
            physicalTap(coordinates(scenario,"#import-language .primary",.5,.5),40);
            waitTrue(scenario,"Boolean(document.querySelector('#comic-deck .comic-page canvas')&&!document.querySelector('#comic-deck').hidden&&document.querySelector('#comic-deck .comic-page').getBoundingClientRect().width>250)");
            evaluate(scenario,"window.__bwGestureSeed()");waitTrue(scenario,"window.__bwGestureSeeded===true");
            final String comic="#comic-deck .comic-page",study="#sheet";
            selectMode(scenario,"double");
            float[] first=coordinates(scenario,comic,.37,238.0/4500.0);
            physicalTap(first,40);SystemClock.sleep(130);
            assertEquals("First physical tap in double mode is inert","true",evaluate(scenario,"document.querySelector('#quick-translation').hidden"));
            SystemClock.sleep(500);pair(first);
            waitTrue(scenario,"!document.querySelector('#quick-translation').hidden&&document.querySelector('.quick-original p').textContent.includes('HELLO WORLD')");
            evaluate(scenario,"document.querySelector('.quick-close').click();true");
            stableBlank(scenario,comic);
            assertEquals("true",evaluate(scenario,"document.querySelector('#quick-translation').hidden"));
            physicalTap(first,620);
            waitTrue(scenario,"!document.querySelector('#quick-translation').hidden&&document.querySelector('.quick-kind').textContent==='Word'");
            evaluate(scenario,"document.querySelector('.quick-close').click();true");
            selectMode(scenario,"single");
            physicalTap(coordinates(scenario,comic,.37,503.0/4500.0),40);
            waitTrue(scenario,"!document.querySelector('#quick-translation').hidden&&document.querySelector('.quick-original p').textContent.includes('READY NOW')");
            evaluate(scenario,"document.querySelector('.quick-close').click();document.querySelector('#comic-study').click();true");
            waitTrue(scenario,"!document.querySelector('#sheet').hidden&&document.querySelector('#sheet[data-page=\"1\"] .hit')!==null");
            waitTrue(scenario,"document.querySelector('#layout').classList.contains('sheet-open')");
            evaluate(scenario,"document.querySelector('#dismiss').click();document.querySelector('#scroll').scrollTop=0;true");
            waitTrue(scenario,"!document.querySelector('#layout').classList.contains('sheet-open')&&window.__bwGestureStable()");
            selectMode(scenario,"double");calibrateBlankTouch(scenario,study);stableBlank(scenario,study);
            first=coordinates(scenario,study,.37,238.0/4500.0);
            physicalTap(first,40);SystemClock.sleep(120);
            assertEquals("Study first physical tap in double mode must not open the panel","false",evaluate(scenario,"document.querySelector('#layout').classList.contains('sheet-open')"));
            SystemClock.sleep(500);pair(first);
            waitTrue(scenario,"document.querySelector('#layout').classList.contains('sheet-open')&&document.querySelector('#term').textContent.includes('HELLO')");
            evaluate(scenario,"document.querySelector('#dismiss').click();document.querySelector('#scroll').scrollTop=0;true");
            waitTrue(scenario,"!document.querySelector('#layout').classList.contains('sheet-open')&&window.__bwGestureStable()");
            selectMode(scenario,"single");physicalTap(coordinates(scenario,study,.37,503.0/4500.0),40);
            waitTrue(scenario,"document.querySelector('#layout').classList.contains('sheet-open')&&document.querySelector('#term').textContent.includes('READY')");
            android.util.Log.i("BookWormGestures","Physical Android touch: webtoon and Study single/double selections, long press, blank double tap leaves zoom/fullscreen unchanged.");
        }
    }
}
