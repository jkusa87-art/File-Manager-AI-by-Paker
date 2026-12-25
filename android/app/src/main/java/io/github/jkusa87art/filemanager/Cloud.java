package io.github.jkusa87art.filemanager;

import android.content.*;
import android.security.keystore.*;
import android.util.Base64;
import org.json.*;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;

/** Podłączone chmury. Ścieżki wyglądają jak „chmura:/numer/folder/plik”. Hasła szyfruje klucz, którego Android nie wydaje poza telefon. */
final class Cloud {
 static final String HEAD="chmura:/";
 static boolean is(String p){return p!=null&&p.startsWith(HEAD);}
 private final Context context;private final Files files;private final SharedPreferences box;private final Map<String,Dav> open=new HashMap<>();
 Cloud(Context c,Files f){context=c;files=f;box=c.getSharedPreferences("chmury",Context.MODE_PRIVATE);}

 /* ---------- konta ---------- */
 private static SecretKey key()throws Exception{
  KeyStore k=KeyStore.getInstance("AndroidKeyStore");k.load(null);if(k.containsAlias("chmury"))return (SecretKey)k.getKey("chmury",null);
  KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");g.init(new KeyGenParameterSpec.Builder("chmury",KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes("GCM").setEncryptionPaddings("NoPadding").setKeySize(256).build());return g.generateKey();
 }
 private static String lock(String s)throws Exception{Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());return Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+":"+Base64.encodeToString(c.doFinal(s.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);}
 private static String unlock(String s)throws Exception{String[] p=s.split(":");Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(p[0],0)));return new String(c.doFinal(Base64.decode(p[1],0)),StandardCharsets.UTF_8);}
 void places(JSONArray out)throws JSONException{for(String id:new TreeSet<>(box.getAll().keySet())){JSONObject o=new JSONObject(box.getString(id,"{}"));out.put(new JSONObject().put("kind","cloud").put("path",HEAD+id).put("name",o.optString("name")));}}
 String add(String name,String url,String user,String pass)throws Exception{
  url=url.trim();if(!url.contains("://"))url="https://"+url;Dav d=new Dav(url,user.trim(),pass);
  try{d.list("");}catch(Dav.Fail e){ // sam adres Nextclouda albo ownClouda
   if(!e.code.equals("address")&&!e.code.equals("cloudno")&&!e.code.equals("missing")||url.contains("remote.php"))throw e;
   url=url.replaceAll("/+$","")+"/remote.php/dav/files/"+android.net.Uri.encode(user.trim())+"/";d=new Dav(url,user.trim(),pass);d.list("");
  }
  String id=Long.toString(System.currentTimeMillis(),36);box.edit().putString(id,new JSONObject().put("name",name).put("url",url).put("user",user.trim()).put("pass",lock(pass)).toString()).commit();synchronized(open){open.put(id,d);}return HEAD+id;
 }
 boolean forget(String path){String id=id(path);box.edit().remove(id).commit();synchronized(open){open.remove(id);}return true;}
 private static String id(String p){String s=p.substring(HEAD.length());int i=s.indexOf('/');return i<0?s:s.substring(0,i);}
 private static String rel(String p){String s=p.substring(HEAD.length());int i=s.indexOf('/');return i<0?"":s.substring(i);}
 private static String last(String p){return p.substring(p.lastIndexOf('/')+1);}
 private static String up(String p){return p.substring(0,p.lastIndexOf('/'));}
 private Dav dav(String p)throws Exception{
  String id=id(p);synchronized(open){Dav d=open.get(id);if(d==null){String s=box.getString(id,null);if(s==null)throw new Files.Fail("missing");JSONObject o=new JSONObject(s);d=new Dav(o.getString("url"),o.getString("user"),unlock(o.getString("pass")));open.put(id,d);}return d;}
 }

 /* ---------- foldery ---------- */
 private static JSONObject row(Dav.Item x)throws JSONException{return new JSONObject().put("n",x.name).put("d",x.dir).put("s",x.size<0&&!x.dir?0:x.size).put("t",x.time);}
 JSONArray list(String p)throws Exception{JSONArray out=new JSONArray();for(Dav.Item x:dav(p).list(rel(p)))out.put(row(x));return out;}
 JSONArray search(String p,String query,Files.Tell tell)throws Exception{
  String q=query.trim().toLowerCase(Locale.ROOT);JSONArray out=new JSONArray();if(q.isEmpty())return out;Deque<String> todo=new ArrayDeque<>();todo.add(p);files.stop=false;int n=0;
  while(!todo.isEmpty()&&!files.stop&&out.length()<500&&n++<400){String d=todo.poll();tell.step(last(d),0,0);List<Dav.Item> l;try{l=dav(d).list(rel(d));}catch(Dav.Fail e){if(d.equals(p))throw e;continue;}
   for(Dav.Item x:l){if(x.name.toLowerCase(Locale.ROOT).contains(q))out.put(row(x).put("p",d+"/"+x.name));if(x.dir)todo.add(d+"/"+x.name);}}
  return out;
 }
 private Dav.Item find(String p)throws Exception{for(Dav.Item x:dav(p).list(rel(up(p))))if(x.name.equals(last(p)))return x;throw new Files.Fail("missing");}
 String mkdir(String p,String n)throws Exception{n=Files.name(n);dav(p).mkdir(rel(p)+"/"+n);return n;}
 String rename(String p,String n)throws Exception{n=Files.name(n);dav(p).move(rel(p),rel(up(p))+"/"+n,find(p).dir,false);return n;}
 int remove(JSONArray l)throws Exception{for(int i=0;i<l.length();i++){String p=l.getString(i);if(rel(p).isEmpty())throw new Files.Fail("path");dav(p).delete(rel(p),find(p).dir);}return l.length();}

 /* ---------- kopiowanie między telefonem i chmurami ---------- */
 private final class Job{long done,total,last;String name="";final Files.Tell tell;Job(Files.Tell t){tell=t;}
  void add(long b)throws Files.Fail{if(files.stop)throw new Files.Fail("stopped");done+=b;long now=System.currentTimeMillis();if(now-last>150){last=now;tell.step(name,done,total);}}}
 private long size(String p,Dav.Item x)throws Exception{if(files.stop)throw new Files.Fail("stopped");if(!x.dir)return Math.max(0,x.size);long n=0;for(Dav.Item y:dav(p).list(rel(p)))n+=size(p+"/"+y.name,y);return n;}
 private static long size(File f){if(!f.isDirectory())return f.length();long n=0;File[] a=f.listFiles();if(a!=null)for(File x:a)n+=size(x);return n;}
 private String free(String dir,String n)throws Exception{Set<String> has=new HashSet<>();for(Dav.Item x:dav(dir).list(rel(dir)))has.add(x.name.toLowerCase(Locale.ROOT));int dot=n.lastIndexOf('.');String b=dot>0?n.substring(0,dot):n,e=dot>0?n.substring(dot):"";String r=n;for(int i=2;has.contains(r.toLowerCase(Locale.ROOT));i++)r=b+" ("+i+")"+e;return r;}
 int transfer(JSONArray paths,String target,boolean move,Files.Tell tell)throws Exception{
  files.stop=false;Job job=new Job(tell);boolean up=is(target);File dir=up?null:files.at(target);List<Dav.Item> items=new ArrayList<>();
  for(int i=0;i<paths.length();i++){String p=paths.getString(i);if((target+"/").startsWith(p+"/"))throw new Files.Fail("into");Dav.Item x=null;if(is(p)){x=find(p);if(!up||!id(p).equals(id(target)))job.total+=size(p,x);}else job.total+=size(files.item(p));items.add(x);}
  if(!up&&job.total>dir.getUsableSpace())throw new Files.Fail("space");
  for(int i=0;i<paths.length();i++){
   String p=paths.getString(i);Dav.Item x=items.get(i);
   if(x!=null&&up&&id(p).equals(id(target))){ // ta sama chmura: robi to serwer
    if(move&&up(p).equals(target))continue;String n=free(target,x.name);tell.step(n,0,0);
    try{dav(p).move(rel(p),rel(target)+"/"+n,x.dir,!move);continue;}catch(Dav.Fail e){if(!e.code.equals("cloudno")&&!e.code.equals("net"))throw e;job.total+=size(p,x);} // np. z jednego podłączonego dysku na drugi
   }
   if(x!=null&&!up){File to=Files.free(dir,x.name);try{down(p,x,to,job);}catch(Exception e){Files.erase(to);throw e;}files.scan(to);}
   else if(x==null)push(files.item(p),target+"/"+free(target,last(p)),job);
   else across(p,x,target+"/"+free(target,x.name),job);
   if(move){if(x!=null)dav(p).delete(rel(p),x.dir);else{File f=files.item(p);Files.erase(f);files.scan(f);}}
  }
  return paths.length();
 }
 private void down(String p,Dav.Item x,File to,Job job)throws Exception{
  job.name=x.name;if(x.dir){if(!to.mkdir())throw new Files.Fail("access");for(Dav.Item y:dav(p).list(rel(p)))down(p+"/"+y.name,y,new File(to,Files.name(y.name)),job);return;}
  File part=new File(to.getParentFile(),to.getName()+".paker-czesc");try{dav(p).get(rel(p),part,job::add);if(!part.renameTo(to))throw new Files.Fail("access");}finally{if(part.exists())part.delete();}if(x.time>0)to.setLastModified(x.time);
 }
 private void push(File f,String p,Job job)throws Exception{
  job.name=f.getName();if(f.isDirectory()){dav(p).mkdir(rel(p));File[] a=f.listFiles();if(a==null)throw new Files.Fail("access");for(File x:a)push(x,p+"/"+x.getName(),job);return;}
  dav(p).put(f,rel(p),job::add);
 }
 private void across(String p,Dav.Item x,String to,Job job)throws Exception{
  if(x.dir){dav(to).mkdir(rel(to));for(Dav.Item y:dav(p).list(rel(p)))across(p+"/"+y.name,y,to+"/"+y.name,job);return;}
  File t=new File(temp(),"przez-"+UUID.randomUUID());try{job.name=x.name;dav(p).get(rel(p),t,b->job.add(b/2));dav(to).put(t,rel(to),b->job.add(b/2));}finally{t.delete();}
 }
 static File temp(Context c){return new File(c.getCacheDir(),"chmura");}
 private File temp(){File d=temp(context);d.mkdirs();return d;}
 /** Plik do otwarcia w innym programie: kopia w pamięci podręcznej; poprzednie kopie znikają. */
 File fetch(String p,Files.Tell tell)throws Exception{
  files.stop=false;Dav.Item x=find(p);File[] old=temp().listFiles();if(old!=null)for(File f:old)if(System.currentTimeMillis()-f.lastModified()>3600_000)Files.erase(f);if(x.size>temp().getUsableSpace())throw new Files.Fail("space");
  File d=new File(temp(),UUID.randomUUID().toString()),to=new File(d,Files.name(x.name));if(!d.mkdirs())throw new Files.Fail("access");Job job=new Job(tell);job.total=x.size;job.name=x.name;try{dav(p).get(rel(p),to,job::add);}catch(Exception e){Files.erase(d);throw e;}return to;
 }
}
