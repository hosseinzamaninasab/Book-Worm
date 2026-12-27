package io.github.hosseinzamaninasab.bookworm.beta;

import android.os.SystemClock;
import android.view.InputDevice;
import android.view.MotionEvent;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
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

// Exercise the same physical tap route as the phone, not DOM .click().
@RunWith(AndroidJUnit4.class)
public class BookWormControlsTest {
    private String evaluate(ActivityScenario<MainActivity> scenario, String script) throws Exception {
        CountDownLatch latch = new CountDownLatch(1);
        AtomicReference<String> result = new AtomicReference<>();
        scenario.onActivity(a -> a.getBridge().getWebView().evaluateJavascript(script, v -> {
            result.set(v); latch.countDown();
        }));
        assertTrue("WebView response timeout", latch.await(10, TimeUnit.SECONDS));
        return result.get();
    }
    private void waitTrue(ActivityScenario<MainActivity> scenario, String condition) throws Exception {
        long end = SystemClock.elapsedRealtime() + 30000;
        while (SystemClock.elapsedRealtime() < end) {
            if ("true".equals(evaluate(scenario, condition))) return;
            SystemClock.sleep(120);
        }
        fail("Condition failed: " + condition + " fixture=" + evaluate(scenario, "String(window.__bwControlsError)"));
    }
    private void tap(ActivityScenario<MainActivity> scenario, String selector) throws Exception {
        JSONArray point = new JSONArray(evaluate(scenario, "(function(){const r=document.querySelector('" + selector + "').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,innerWidth]})()"));
        int[] loc = new int[2];
        float[] scale = {1};
        scenario.onActivity(a -> {
            a.getBridge().getWebView().getLocationOnScreen(loc);
            scale[0] = (float)(a.getBridge().getWebView().getWidth()/point.optDouble(2, 1));
        });
        float x = loc[0] + (float)point.getDouble(0)*scale[0], y = loc[1] + (float)point.getDouble(1)*scale[0];
        long start = SystemClock.uptimeMillis();
        for (int action : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) {
            MotionEvent event = MotionEvent.obtain(start, SystemClock.uptimeMillis(), action, x, y, 0);
            event.setSource(InputDevice.SOURCE_TOUCHSCREEN);
            InstrumentationRegistry.getInstrumentation().sendPointerSync(event);
            event.recycle();
            SystemClock.sleep(45);
        }
    }
    private void bars(ActivityScenario<MainActivity> scenario, boolean visible) throws Exception {
        long end = SystemClock.elapsedRealtime()+5000;
        while (SystemClock.elapsedRealtime()<end) {
            boolean[] match={false};
            scenario.onActivity(a -> {
                WindowInsetsCompat insets=ViewCompat.getRootWindowInsets(a.getWindow().getDecorView());
                match[0]=insets!=null && insets.isVisible(WindowInsetsCompat.Type.statusBars())==visible &&
                    insets.isVisible(WindowInsetsCompat.Type.navigationBars())==visible;
            });
            if(match[0])return;
            SystemClock.sleep(100);
        }
        fail("Android status/navigation bars did not " + (visible?"restore":"hide"));
    }
    private void full(ActivityScenario<MainActivity> scenario) throws Exception {
        evaluate(scenario, "window.__bwBeforeHeight=document.querySelector('#scroll').clientHeight");
        tap(scenario,"#full");
        waitTrue(scenario,"document.documentElement.classList.contains('comic-immersive') && document.querySelector('#scroll').clientHeight>window.__bwBeforeHeight");
        bars(scenario,false);
        tap(scenario,"#comic-exit-focus");
        waitTrue(scenario,"!document.documentElement.classList.contains('comic-immersive') && document.querySelector('.controls').getBoundingClientRect().height>0");
        bars(scenario,true);
    }
    private void fit(ActivityScenario<MainActivity> scenario, String selector) throws Exception {
        String width="document.querySelector('" + selector + "')?.getBoundingClientRect().width";
        evaluate(scenario,"window.__bwBeforeWidth="+width);
        waitTrue(scenario,"window.__bwBeforeWidth>250");
        tap(scenario,"#fit");
        waitTrue(scenario,width+"<window.__bwBeforeWidth*.75");
        tap(scenario,"#fit");
        waitTrue(scenario,"Math.abs("+width+"-window.__bwBeforeWidth)<4");
    }
    @Test public void actualAndroidFitAndFullScreenInBothReadingModes() throws Exception {
        try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)) {
            waitTrue(scenario,"Boolean(document.documentElement.dataset.nativeAndroid==='true' && document.querySelector('#translation-setup')?.dataset.configured==='true')");
            // Original vector-only PDF (no protected artwork) is imported through
            // the actual file input, then the user-facing layout is selected.
            evaluate(scenario, "(async()=>{try{const stream='0.8 0.8 0.8 rg 0 0 800 4500 re f 0.2 0.4 0.6 rg 0 3900 800 200 re f\\n';"
                +"const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 800 4500] /Resources << >> /Contents 4 0 R >>','<< /Length '+stream.length+' >>\\nstream\\n'+stream+'endstream'];"
                +"let pdf='%PDF-1.4\\n',offsets=[0];for(let i=0;i<objs.length;i++){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\\n'+objs[i]+'\\nendobj\\n'}const xref=pdf.length;pdf+='xref\\n0 5\\n0000000000 65535 f \\n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \\n').join('')+'trailer\\n<< /Size 5 /Root 1 0 R >>\\nstartxref\\n'+xref+'\\n%%EOF\\n';"
                +"const input=document.querySelector('#import-file'),dt=new DataTransfer();dt.items.add(new File([pdf],'Original reader controls.pdf',{type:'application/pdf'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));}catch(e){window.__bwControlsError=String(e)}})();true");
            waitTrue(scenario,"document.querySelector('#import-language').open");
            evaluate(scenario,"document.querySelector('#import-layout').value='webtoon';document.querySelector('#source-language').value='en-comic';true");
            tap(scenario,"#import-language .primary");
            waitTrue(scenario,"Boolean(document.querySelector('#comic-deck .comic-page canvas') && document.querySelector('#comic-deck .comic-page').getBoundingClientRect().width>250)");
            full(scenario);
            fit(scenario,"#comic-deck .comic-page");
            tap(scenario,"#open-panel");
            waitTrue(scenario,"Boolean(!document.querySelector('#comic-return').hidden && document.querySelector('#sheet').dataset.page)");
            if ("true".equals(evaluate(scenario,"document.querySelector('#dismiss').getBoundingClientRect().height>0"))) tap(scenario,"#dismiss");
            waitTrue(scenario,"document.querySelector('#sheet').getBoundingClientRect().width>250");
            full(scenario);
            fit(scenario,"#sheet");
            assertEquals("true",evaluate(scenario,"(()=>{const a=getComputedStyle(document.querySelector('#comic-return')),b=getComputedStyle(document.querySelector('#shelf'));return a.backgroundColor==='rgba(0, 0, 0, 0)'&&a.borderTopColor==='rgba(0, 0, 0, 0)'&&a.color===b.color})()"));
            android.util.Log.i("BookWormControls", "Physical touch: comic and Study Fit width/page, native system bars hide/restore, matching study icon all verified.");
        }
    }
}
