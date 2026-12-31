package io.github.hosseinzamaninasab.bookworm.beta;

import android.os.SystemClock;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

// Executed against the actual 2.3.2 and 2.3.3 release APKs, re-signed
// with an ephemeral CI key. Only the emulator contains the synthetic library.
@RunWith(AndroidJUnit4.class)
public class BookWormUpgradeTest {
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
        long end = SystemClock.elapsedRealtime() + 60000;
        while (SystemClock.elapsedRealtime() < end) {
            if ("true".equals(evaluate(scenario, condition))) return;
            SystemClock.sleep(150);
        }
        fail("Upgrade condition failed: "+condition+" error="+evaluate(scenario,"String(window.__upgradeError)"));
    }
    private void ready(ActivityScenario<MainActivity> scenario) throws Exception {
        assertEquals("io.github.hosseinzamaninasab.bookworm",InstrumentationRegistry.getInstrumentation().getTargetContext().getPackageName());
        waitTrue(scenario,"Boolean(location.origin==='https://localhost' && document.querySelector('#translation-setup')?.dataset.configured==='true')");
    }
    @Test public void seedOldRelease() throws Exception {
        try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)) {
            ready(scenario);
            waitTrue(scenario,"document.querySelector('#about-version')?.textContent==='2.3.2'");
            evaluate(scenario,"(async()=>{try{const {put}=await import(new URL('./storage.mjs',location.href).href);"
                +"for(const [key,value] of Object.entries({appearance:{palette:'terracotta',mode:'dark'},interfaceLanguage:'fa',nativeComicTapGesture:'double',autoOCR:false,tapTranslation:{target:'fa',enabled:true,saveOffline:false,schema:2},rtlPages:true}))await put('prefs',{key,value});"
                +"const key='upgrade-ci-fixture';const now=Date.now();"
                +"const stream='0.8 0.8 0.8 rg 0 0 300 500 re f\\n';"
                +"const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 >>',...Array.from({length:3},()=> '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 500] /Resources << >> /Contents 6 0 R >>'),'<< /Length '+stream.length+' >>\\nstream\\n'+stream+'endstream'];"
                +"let doc='%PDF-1.4\\n',offsets=[0];for(let i=0;i<objs.length;i++){offsets.push(doc.length);doc+=(i+1)+' 0 obj\\n'+objs[i]+'\\nendobj\\n'}const xref=doc.length;doc+='xref\\n0 7\\n0000000000 65535 f \\n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \\n').join('')+'trailer\\n<< /Size 7 /Root 1 0 R >>\\nstartxref\\n'+xref+'\\n%%EOF\\n';"
                +"const fixture=new Blob([doc],{type:'application/pdf'});"
                +"await put('books',{key,title:'Upgrade fixture',pages:3,size:fixture.size,language:'en-comic',start:1,updated:now,progress:{page:2,visited:[1,2],updated:now}});"
                +"await put('files',{key,pdf:fixture});"
                +"await put('corrections',{key:[key,1],id:1,book:key,value:'corrected source',updated:now});"
                +"window.__upgradeDone=true;}catch(e){window.__upgradeError=String(e)}})();true");
            waitTrue(scenario,"window.__upgradeDone===true");
        }
    }
    @Test public void verifyNewRelease() throws Exception {
        try(ActivityScenario<MainActivity> scenario=ActivityScenario.launch(MainActivity.class)) {
            ready(scenario);
            waitTrue(scenario,"document.querySelector('#about-version')?.textContent==='2.3.3'");
            waitTrue(scenario,"document.documentElement.dataset.palette==='terracotta' && document.documentElement.classList.contains('dark') && document.documentElement.lang.startsWith('fa') && document.querySelector('#native-translate-tap')?.value==='double' && document.querySelector('#auto-ocr')?.checked===false && document.querySelector('#book-title')?.textContent==='Upgrade fixture' && Number(document.querySelector('#page')?.value)===2");
            evaluate(scenario,"(async()=>{try{const {get,storedPdf}=await import(new URL('./storage.mjs',location.href).href);const {openPdf}=await import(new URL('./pdf.mjs',location.href).href);const key='upgrade-ci-fixture';"
                +"const b=await get('books',key),f=await storedPdf(key),c=await get('corrections',[key,1]);"
                +"const t=(await get('prefs','tapTranslation')).value,r=(await get('prefs','rtlPages')).value;"
                +"const documentPdf=await openPdf(f);const reopened=documentPdf.numPages===3;await documentPdf.destroy();window.__upgradeDone=Boolean(reopened&&b.title==='Upgrade fixture'&&b.progress.page===2&&b.progress.visited.join(',')==='1,2'&&b.size===f.size&&(await f.text()).startsWith('%PDF-1.4')&&c.value==='corrected source'&&t.target==='fa'&&t.enabled===true&&t.saveOffline===false&&r===true);"
                +"}catch(e){window.__upgradeError=String(e)}})();true");
            waitTrue(scenario,"window.__upgradeDone===true");
        }
    }
}
