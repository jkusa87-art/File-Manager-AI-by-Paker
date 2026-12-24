package io.github.jkusa87art.filemanager;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.os.Environment;
import android.os.SystemClock;
import android.view.ViewGroup;
import android.webkit.WebView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
import java.util.zip.*;

/** Prawdziwe pliki w pamięci emulatora, prawdziwe okno programu. */
public final class PhoneTest extends Instrumentation {
 private WebView web;
 @Override public void onCreate(Bundle b){super.onCreate(b);start();}
 private static void check(boolean ok,String what){if(!ok)throw new AssertionError(what);}
 private static void write(File f,String s)throws IOException{try(FileOutputStream o=new FileOutputStream(f)){o.write(s.getBytes(StandardCharsets.UTF_8));}}
 private static String read(File f)throws IOException{try(DataInputStream i=new DataInputStream(new FileInputStream(f))){byte[] b=new byte[(int)f.length()];i.readFully(b);return new String(b,StandardCharsets.UTF_8);}}
 private static JSONArray paths(File... f){JSONArray a=new JSONArray();for(File x:f)a.put(x.getPath());return a;}
 private static void fails(String code,Callable<?> c)throws Exception{try{c.call();}catch(Files.Fail e){check(code.equals(e.getMessage()),code+" != "+e.getMessage());return;}throw new AssertionError("brak błędu "+code);}
 private static void erase(File f){File[] a=f.listFiles();if(a!=null)for(File x:a)erase(x);f.delete();}
 private String js(String e)throws Exception{CountDownLatch d=new CountDownLatch(1);AtomicReference<String> r=new AtomicReference<>();runOnMainSync(()->web.evaluateJavascript(e,v->{r.set(v);d.countDown();}));check(d.await(35,TimeUnit.SECONDS),"WebView: "+e);return r.get();}
 private void expect(String e)throws Exception{long until=SystemClock.uptimeMillis()+30000;while(SystemClock.uptimeMillis()<until){if("true".equals(js(e)))return;SystemClock.sleep(250);}throw new AssertionError(e+" / "+js("document.body.innerText.slice(0,400)"));}
 private void files()throws Exception{
  Files f=new Files(getTargetContext());Files.Tell t=(n,d,s)->{};
  File root=Environment.getExternalStorageDirectory(),A=new File(root,"Paker próba"),B=new File(root,"Paker cel");erase(A);erase(B);check(A.mkdir()&&B.mkdir(),"mkdir");
  File doc=new File(A,"notatka ąę.txt"),dir=new File(A,"Folder"),deep=new File(dir,"w środku.txt");check(dir.mkdir(),"mkdir 2");write(doc,"pierwsza");write(deep,"druga");
  check(f.list(A.getPath()).length()==2,"lista");
  f.transfer(paths(doc,dir),B.getPath(),false,t);f.transfer(paths(doc),B.getPath(),false,t);
  check(read(new File(B,"notatka ąę.txt")).equals("pierwsza")&&read(new File(B,"notatka ąę (2).txt")).equals("pierwsza")&&read(new File(B,"Folder/w środku.txt")).equals("druga")&&doc.exists(),"kopiowanie, nic nie nadpisane");
  fails("into",()->f.transfer(paths(dir),dir.getPath(),true,t));fails("path",()->f.list("/data"));fails("path",()->f.list(A.getPath()+"/../../../../data"));fails("name",()->f.mkdir(A.getPath(),"a/b"));fails("exists",()->f.mkdir(A.getPath(),"Folder"));
  f.rename(doc.getPath(),"nowa.txt");File now=new File(A,"nowa.txt");check(now.exists(),"nazwa");
  f.transfer(paths(now),B.getPath(),true,t);check(!now.exists()&&new File(B,"nowa.txt").exists(),"przeniesienie");
  check(f.search(A.getPath(),"ŚRODKU",t).length()==1,"szukanie");
  f.remove(paths(new File(B,"nowa.txt")));check(!new File(B,"nowa.txt").exists(),"kosz");
  JSONArray bin=f.trash();JSONObject last=null;for(int i=0;i<bin.length();i++)if(bin.getJSONObject(i).getString("from").equals(new File(B,"nowa.txt").getCanonicalPath()))last=bin.getJSONObject(i);check(last!=null,"wpis w koszu");
  f.restore(new JSONArray().put(last.getString("p")));check(read(new File(B,"nowa.txt")).equals("pierwsza"),"przywrócenie");
  f.zip(paths(dir,new File(B,"nowa.txt")),A.getPath(),"paczka",t);f.unzip(new File(A,"paczka.zip").getPath(),t);check(read(new File(A,"paczka/Folder/w środku.txt")).equals("druga")&&read(new File(A,"paczka/nowa.txt")).equals("pierwsza"),"ZIP");
  File bad=new File(A,"zly.zip");try(ZipOutputStream z=new ZipOutputStream(new FileOutputStream(bad))){z.putNextEntry(new ZipEntry("../../ucieczka.txt"));z.write(1);z.closeEntry();}
  try{f.unzip(bad.getPath(),t);throw new AssertionError("zły ZIP");}catch(Files.Fail e){check("archive".equals(e.getMessage()),"zły ZIP: "+e.getMessage());}
  check(!new File(root,"ucieczka.txt").exists()&&!new File(A,"zly").exists(),"plik poza folderem");
 }
 @Override public void onStart(){
  Bundle out=new Bundle();int code=Activity.RESULT_CANCELED;
  try{
   files();
   Activity a=startActivitySync(new Intent(getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
   AtomicReference<WebView> w=new AtomicReference<>();runOnMainSync(()->w.set((WebView)((ViewGroup)((ViewGroup)a.findViewById(android.R.id.content)).getChildAt(0)).getChildAt(0)));web=w.get();
   expect("document.querySelectorAll('.disk').length>0&&document.querySelectorAll('.tile').length>1");
   js("document.querySelector('.disk').click()");expect("[...document.querySelectorAll('.row b')].some(x=>x.textContent==='Paker próba')");
   js("[...document.querySelectorAll('.row')].find(x=>x.innerText.includes('Paker próba')).click()");expect("[...document.querySelectorAll('.row b')].some(x=>x.textContent==='paczka.zip')");
   expect("!!document.querySelector('#paker-settings')&&!!document.querySelector('#paker-ad img')");
   // drugie okno: otwarcie, ten sam układ obok, kopiowanie prosto do drugiego okna
   String two="document.querySelectorAll('.pane')[1]";File cel=new File(Environment.getExternalStorageDirectory(),"Paker cel/paczka.zip");check(!cel.exists(),"plik już jest w celu");
   js("document.querySelector('#two').click()");expect(two+".querySelectorAll('.disk').length>0&&"+two+".offsetHeight>80");
   js(two+".querySelector('.disk').click()");expect("[..."+two+".querySelectorAll('.row')].some(x=>x.innerText.includes('Paker cel'))");
   js("[..."+two+".querySelectorAll('.row')].find(x=>x.innerText.includes('Paker cel')).click()");expect("[..."+two+".querySelectorAll('.row b')].some(x=>x.textContent==='nowa.txt')");
   js("[...document.querySelector('.pane').querySelectorAll('.row')].find(x=>x.innerText.includes('paczka.zip')).querySelector('.dots').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
   js("document.querySelector('#act button').click()");expect("document.querySelector('#dlg').open");js("document.querySelector('#dy').click()");
   expect("[..."+two+".querySelectorAll('.row b')].some(x=>x.textContent==='paczka.zip')");check(cel.length()>0,"kopia w drugim oknie");
   SystemClock.sleep(800);runOnMainSync(()->{});code=Activity.RESULT_OK;out.putString("stream","\nPHONE_TEST_PASS\n");
  }catch(Throwable e){StringWriter s=new StringWriter();e.printStackTrace(new PrintWriter(s));out.putString("stream","\nPHONE_TEST_FAIL "+s+"\n");}
  finish(code,out);
 }
}
