package io.github.jkusa87art.filemanager;

import android.app.Activity;
import android.content.Intent;
import android.content.ClipData;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.view.View;
import org.json.*;
import java.util.*;
import java.util.concurrent.*;
import java.io.*;

public class MainActivity extends Activity {
 private WebView web;
 private android.widget.FrameLayout frame;
 private volatile int era; // które to już okno: odpowiedzi dla poprzedniego przepadają
 private boolean gone,shown;
 private static long goneAt=-60000;
 private Files files;
 private Cloud cloud;
 // osobny wątek dla długich operacji, żeby podczas kopiowania dało się dalej przeglądać foldery
 private final ExecutorService work=Executors.newSingleThreadExecutor(),quick=Executors.newFixedThreadPool(3);
 private static final String HOME="file:///android_asset/index.html";
 @Override public void onCreate(Bundle b){
  super.onCreate(b);files=new Files(getApplicationContext());cloud=new Cloud(getApplicationContext(),files);
  // Android 15 rysuje pod paskami systemowymi: treść odsuwamy od paska stanu, wcięcia i klawiatury.
  frame=new android.widget.FrameLayout(this);
  boolean night=(getResources().getConfiguration().uiMode&android.content.res.Configuration.UI_MODE_NIGHT_MASK)==android.content.res.Configuration.UI_MODE_NIGHT_YES;
  frame.setBackgroundColor(night?0xFF19232F:0xFFFFFFFF);
  frame.setOnApplyWindowInsetsListener((v,insets)->{
   if(android.os.Build.VERSION.SDK_INT>=30){
    android.graphics.Insets i=insets.getInsets(android.view.WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime());
    v.setPadding(i.left,i.top,i.right,i.bottom);return android.view.WindowInsets.CONSUMED;
   }
   return v.onApplyWindowInsets(insets);
  });
  setContentView(frame);
  if(!night&&android.os.Build.VERSION.SDK_INT>=30&&getWindow().getInsetsController()!=null){int light=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;getWindow().getInsetsController().setSystemBarsAppearance(light,light);}
  page();
  if(android.os.Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::back);
 }
 /** Strona programu; po braku pamięci wczytywana od nowa w tym samym oknie, więc kopiowanie trwa dalej. */
 private void page(){
  web=new WebView(this);frame.addView(web);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setBlockNetworkLoads(true);
  web.setWebChromeClient(new WebChromeClient());
  web.setWebViewClient(new WebViewClient(){
   /* Gdy systemowi zabraknie pamięci, zamyka proces strony. Bez tej obsługi Android zamykał wtedy cały program, razem z trwającym kopiowaniem. */
   @Override public boolean onRenderProcessGone(WebView w,RenderProcessGoneDetail d){
    android.util.Log.w("PakerFiles","WebView renderer gone, crash="+d.didCrash());
    if(w!=web)return true;
    gone=true;era++;frame.removeView(w);if(shown)frame.post(MainActivity.this::revive);return true;
   }
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){if(r.hasGesture())new Links().openUrl(r.getUrl().toString());return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    String u=r.getUrl().toString();
    if(u.matches("file:///android_asset/[a-z-]+\\.(html|js|css|png|webp)"))return null;
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  web.addJavascriptInterface(new Bridge(),"AndroidFiles");web.addJavascriptInterface(new Links(),"PakerAndroid");web.loadUrl(HOME);
 }
 private void revive(){
  if(!gone||isFinishing()||isDestroyed())return;
  gone=false;long now=android.os.SystemClock.elapsedRealtime();boolean again=now-goneAt<10000;goneAt=now;
  if(again){finish();return;} // pada raz za razem: nie kręcimy się w kółko
  web.destroy();page();
 }
 @Override protected void onStart(){super.onStart();shown=true;if(gone)frame.post(this::revive);}
 @Override protected void onStop(){shown=false;super.onStop();}
 /** Strona Paker i uwagi otwierają się w przeglądarce; okno programu nie łączy się z internetem, a z chmurą rozmawia tylko Dav.java. */
 private class Links{
  @JavascriptInterface public String version(){try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}catch(Exception e){return "";}}
  /** „Aktualizuj” przy nowej wersji: Menedżer aplikacji Paker instaluje sam; bez niego program otwiera plik z wydania. */
  @JavascriptInterface public boolean openManager(){
   String p="io.github.jkusa87art.pakermenedzer";Intent i=getPackageManager().getLaunchIntentForPackage(p);if(i==null)i=getPackageManager().getLeanbackLaunchIntentForPackage(p);if(i==null)return false;
   final Intent go=i;runOnUiThread(()->{try{startActivity(go);}catch(android.content.ActivityNotFoundException e){/* brak programu */}});return true;
  }
  @JavascriptInterface public void openUrl(String url){
   Uri u=Uri.parse(url==null?"":url);
   if(!"https".equals(u.getScheme())||!("koofr.eu".equals(u.getHost())||"pakersoft.com".equals(u.getHost())||"github.com".equals(u.getHost())))return;
   runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(android.content.ActivityNotFoundException e){/* brak przeglądarki */}});
  }
 }
 private void js(String call){runOnUiThread(()->{if(!gone&&!isFinishing()&&!isDestroyed())web.evaluateJavascript(call,null);});}
 private void reply(int from,String id,boolean ok,Object value){if(from==era)js("window.fileReply("+JSONObject.quote(id)+","+ok+","+(value instanceof String?JSONObject.quote((String)value):String.valueOf(JSONObject.wrap(value)))+")");}
 private void back(){web.evaluateJavascript("window.pakerBack()",r->{if(!"true".equals(r))finish();});}
 @Override public void onBackPressed(){back();}
 /** Pilot telewizora: Menu otwiera menu zaznaczonego pliku. */
 @Override public boolean dispatchKeyEvent(android.view.KeyEvent e){
  if(e.getKeyCode()==android.view.KeyEvent.KEYCODE_MENU){if(e.getAction()==android.view.KeyEvent.ACTION_DOWN&&e.getRepeatCount()==0)js("window.pakerMenu&&window.pakerMenu()");return true;}
  return super.dispatchKeyEvent(e);
 }
 @Override protected void onResume(){super.onResume();if(web!=null)js("window.fileState&&window.fileState("+granted()+")");}

 /* ---------- zgoda na pliki ---------- */
 private boolean granted(){
  if(android.os.Build.VERSION.SDK_INT>=30)return android.os.Environment.isExternalStorageManager();
  return checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)==android.content.pm.PackageManager.PERMISSION_GRANTED;
 }
 private void askAccess(){
  if(android.os.Build.VERSION.SDK_INT<30){requestPermissions(new String[]{android.Manifest.permission.READ_EXTERNAL_STORAGE,android.Manifest.permission.WRITE_EXTERNAL_STORAGE},3);return;}
  try{startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,Uri.parse("package:"+getPackageName())));}
  catch(android.content.ActivityNotFoundException e){try{startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION));}catch(android.content.ActivityNotFoundException x){try{startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));}catch(android.content.ActivityNotFoundException y){/* brak ustawień */}}}
 }
 @Override public void onRequestPermissionsResult(int code,String[] p,int[] r){super.onRequestPermissionsResult(code,p,r);js("window.fileState&&window.fileState("+granted()+")");}

 private void open(File f)throws Exception{
  Uri u=OpenProvider.uri(this,f);Intent i=new Intent(Intent.ACTION_VIEW).setDataAndType(u,OpenProvider.mime(f.getName())).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
  startActivity(i);
 }
 private void share(JSONArray paths)throws Exception{
  ArrayList<Uri> all=new ArrayList<>();String type=null;
  for(int i=0;i<paths.length();i++){File f=files.at(paths.getString(i));if(!f.isFile())throw new Files.Fail("path");all.add(OpenProvider.uri(this,f));String m=OpenProvider.mime(f.getName());type=type==null||type.equals(m)?m:"*/*";}
  if(all.isEmpty())throw new Files.Fail("path");
  Intent i=new Intent(all.size()==1?Intent.ACTION_SEND:Intent.ACTION_SEND_MULTIPLE).setType(type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
  if(all.size()==1)i.putExtra(Intent.EXTRA_STREAM,all.get(0));else i.putParcelableArrayListExtra(Intent.EXTRA_STREAM,all);
  ClipData clip=ClipData.newRawUri("",all.get(0));for(int n=1;n<all.size();n++)clip.addItem(new ClipData.Item(all.get(n)));i.setClipData(clip);
  startActivity(Intent.createChooser(i,null));
 }

 private class Bridge {
  private final int my=era;
  @JavascriptInterface public String version(){try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}catch(Exception e){return "";}}
  @JavascriptInterface public boolean granted(){return MainActivity.this.granted();}
  @JavascriptInterface public void access(){runOnUiThread(MainActivity.this::askAccess);}
  /** Kolor pasków systemu idzie za trybem jasny / ciemny wybranym w programie. */
  @JavascriptInterface public void theme(boolean dark){runOnUiThread(()->{
   frame.setBackgroundColor(dark?0xFF19232F:0xFFFFFFFF);
   if(android.os.Build.VERSION.SDK_INT>=30&&getWindow().getInsetsController()!=null){int m=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;getWindow().getInsetsController().setSystemBarsAppearance(dark?0:m,m);}
  });}
  @JavascriptInterface public void stop(){files.stop=true;}
  @JavascriptInterface public void request(String id,String method,String args){
   if(id==null||!id.matches("[0-9]{1,12}")||method==null||args==null)return;
   boolean slow=method.matches("transfer|zip|unzip|search|remove|restore|erase|fetch");
   (slow?work:quick).submit(()->{try{
    if(!MainActivity.this.granted())throw new Files.Fail("access");
    JSONArray a=new JSONArray(args);Object r;Files.Tell tell=(n,d,t)->{if(my==era)js("window.fileStep("+JSONObject.quote(n)+","+d+","+t+")");};
    JSONArray first=a.optJSONArray(0);boolean cl=Cloud.is(first!=null?first.optString(0):a.optString(0)); // ścieżka w chmurze
    switch(method){
     case "places": {JSONArray p=files.places();cloud.places(p);r=p;break;}
     case "list": r=cl?cloud.list(a.getString(0)):files.list(a.getString(0));break;
     case "cloudAdd": r=cloud.add(a.getString(0),a.getString(1),a.getString(2),a.getString(3));break;
     case "cloudForget": r=cloud.forget(a.getString(0));break;
     case "fetch": open(cloud.fetch(a.getString(0),tell));r=true;break;
     case "size": r=files.size(a.getJSONArray(0));break;
     case "thumb": r=files.thumb(a.getString(0));break;
     case "search": r=cl?cloud.search(a.getString(0),a.getString(1),tell):files.search(a.getString(0),a.getString(1),tell);break;
     case "mkdir": r=cl?cloud.mkdir(a.getString(0),a.getString(1)):files.mkdir(a.getString(0),a.getString(1));break;
     case "rename": r=cl?cloud.rename(a.getString(0),a.getString(1)):files.rename(a.getString(0),a.getString(1));break;
     case "transfer": r=cl||Cloud.is(a.getString(1))?cloud.transfer(a.getJSONArray(0),a.getString(1),a.getBoolean(2),tell):files.transfer(a.getJSONArray(0),a.getString(1),a.getBoolean(2),tell);break;
     case "remove": r=cl?cloud.remove(a.getJSONArray(0)):files.remove(a.getJSONArray(0));break;
     case "trash": r=files.trash();break;
     case "restore": r=files.restore(a.getJSONArray(0));break;
     case "erase": r=files.erase(a.getJSONArray(0));break;
     case "zip": r=files.zip(a.getJSONArray(0),a.getString(1),a.getString(2),tell);break;
     case "unzip": r=files.unzip(a.getString(0),tell);break;
     case "open": open(files.at(a.getString(0)));r=true;break;
     case "share": share(a.getJSONArray(0));r=true;break;
     default: throw new Files.Fail("path");
    }
    reply(my,id,true,r);
   }catch(Files.Fail|Dav.Fail e){reply(my,id,false,e.getMessage());}
   catch(android.content.ActivityNotFoundException e){reply(my,id,false,"noapp");}
   catch(Exception|OutOfMemoryError e){android.util.Log.w("PakerFiles",method,e);reply(my,id,false,String.valueOf(e.getMessage()).contains("ENOSPC")?"space":"error");}});
  }
 }
 @Override protected void onDestroy(){files.stop=true;work.shutdown();quick.shutdownNow();web.removeJavascriptInterface("AndroidFiles");web.destroy();super.onDestroy();}
}
