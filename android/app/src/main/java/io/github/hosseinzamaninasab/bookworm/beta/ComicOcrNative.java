package io.github.hosseinzamaninasab.bookworm.beta;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.SystemClock;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.paddle.ocr.PaddleEngine;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicInteger;

/** Preview native English comic OCR. Only a bounded local bitmap crosses the bridge. */
@CapacitorPlugin(name="ComicOcrNative")
public final class ComicOcrNative extends Plugin {
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private final AtomicInteger generation=new AtomicInteger();
    private PaddleEngine paddle;
    private static final int MAX_SIDE=1600,MAX_ENCODED=8*1024*1024;
    private void prepare() {
        if(paddle==null)paddle=new PaddleEngine(getContext().getApplicationContext());
    }
    @PluginMethod public void warm(PluginCall call) {
        final int ticket=generation.get();
        worker.execute(()->{
            try {
                if(ticket==generation.get())prepare();
                JSObject result=new JSObject(); result.put("engine","paddle-v6"); call.resolve(result);
            } catch(Exception|LinkageError e){call.reject("Could not prepare PaddleOCR");}
        });
    }
    @PluginMethod public void recognize(PluginCall call) {
        String encoded=call.getString("base64");
        Integer psm=call.getInt("psm",6);
        Integer detSide=call.getInt("detSide",480);
        if(encoded==null||encoded.length()>MAX_ENCODED||detSide==null||(detSide!=480&&detSide!=704)||psm==null||(psm!=6&&psm!=7&&psm!=11)){call.reject("Invalid OCR crop");return;}
        final int ticket=generation.incrementAndGet();
        worker.execute(()->{
            Bitmap bitmap=null;
            try {
                if(ticket!=generation.get()){call.reject("OCR superseded");return;}
                long began=SystemClock.elapsedRealtime();
                byte[] bytes=Base64.decode(encoded,Base64.DEFAULT);
                BitmapFactory.Options options=new BitmapFactory.Options();
                options.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);
                if(options.outWidth<=0||options.outHeight<=0||options.outWidth>MAX_SIDE||options.outHeight>MAX_SIDE)
                    throw new IllegalArgumentException("Invalid OCR dimensions");
                options.inJustDecodeBounds=false;options.inPreferredConfig=Bitmap.Config.ARGB_8888;
                bitmap=BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);
                if(bitmap==null)throw new IllegalArgumentException("Invalid OCR bitmap");
                prepare();long ready=SystemClock.elapsedRealtime();
                JSArray words=new JSArray(paddle.recognize(bitmap,detSide).toString());
                if(ticket!=generation.get()){call.reject("OCR superseded");return;}
                JSObject result=new JSObject();result.put("words",words);result.put("engine","paddle-v6");result.put("detSide",detSide);
                result.put("setupMs",ready-began);result.put("recognizeMs",SystemClock.elapsedRealtime()-ready);call.resolve(result);
            }catch(Exception|LinkageError e){call.reject("PaddleOCR failed");}
            finally{if(bitmap!=null)bitmap.recycle();}
        });
    }
    @PluginMethod public void cancel(PluginCall call){generation.incrementAndGet();call.resolve();}
    @Override protected void handleOnDestroy(){
        generation.incrementAndGet();
        worker.execute(()->{if(paddle!=null){try{paddle.close();}finally{paddle=null;}}});
        worker.shutdown();super.handleOnDestroy();
    }
}
