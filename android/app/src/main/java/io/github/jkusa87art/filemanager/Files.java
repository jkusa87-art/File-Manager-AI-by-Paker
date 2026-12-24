package io.github.jkusa87art.filemanager;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadataRetriever;
import android.media.MediaScannerConnection;
import android.os.Environment;
import android.os.StatFs;
import android.os.storage.StorageManager;
import android.os.storage.StorageVolume;
import android.util.Base64;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.zip.*;

/** Operacje na plikach telefonu. Działa tylko w pamięci telefonu i na karcie SD; nic nie jest nadpisywane, a usunięte pliki trafiają do kosza. */
final class Files {
 static final String TRASH=".PakerKosz";
 private static final String FROM="skad.txt";
 static final class Fail extends Exception { Fail(String code){super(code);} }
 interface Tell { void step(String name,long done,long total); }

 private final Context context;
 volatile boolean stop;
 Files(Context c){context=c;}

 /* ---------- miejsca ---------- */
 List<File> roots(){
  List<File> out=new ArrayList<>();
  out.add(Environment.getExternalStorageDirectory());
  StorageManager sm=(StorageManager)context.getSystemService(Context.STORAGE_SERVICE);
  if(android.os.Build.VERSION.SDK_INT>=30){
   for(StorageVolume v:sm.getStorageVolumes()){File d=v.getDirectory();if(d!=null&&!out.contains(d)&&Environment.MEDIA_MOUNTED.equals(v.getState()))out.add(d);}
  }else for(File d:context.getExternalFilesDirs(null)){ // karta SD: …/Android/data/program/files
   if(d==null)continue;int i=d.getPath().indexOf("/Android/data/");if(i>0){File r=new File(d.getPath().substring(0,i));if(!out.contains(r))out.add(r);}
  }
  return out;
 }
 JSONArray places()throws JSONException{
  JSONArray out=new JSONArray();List<File> roots=roots();
  for(int i=0;i<roots.size();i++){
   File r=roots.get(i);long free=0,total=0;
   try{StatFs s=new StatFs(r.getPath());free=s.getAvailableBytes();total=s.getTotalBytes();}catch(IllegalArgumentException e){/* odłączona karta */}
   out.put(new JSONObject().put("kind",i==0?"phone":"card").put("path",r.getPath()).put("name",i==0?"":r.getName()).put("free",free).put("total",total));
  }
  String[][] dirs={{"download",Environment.DIRECTORY_DOWNLOADS},{"camera",Environment.DIRECTORY_DCIM},{"pictures",Environment.DIRECTORY_PICTURES},{"movies",Environment.DIRECTORY_MOVIES},{"music",Environment.DIRECTORY_MUSIC},{"documents",Environment.DIRECTORY_DOCUMENTS}};
  for(String[] d:dirs){File f=new File(roots.get(0),d[1]);if(f.isDirectory())out.put(new JSONObject().put("kind",d[0]).put("path",f.getPath()));}
  return out;
 }
 /** Ścieżka musi leżeć w pamięci telefonu albo na karcie. */
 File at(String path)throws Fail,IOException{
  if(path==null||path.isEmpty()||path.indexOf('\0')>=0)throw new Fail("path");
  String p=new File(path).getCanonicalPath();
  for(File r:roots()){String b=r.getCanonicalPath();if(p.equals(b)||p.startsWith(b+"/"))return new File(p);}
  throw new Fail("path");
 }
 private File root(File f)throws IOException,Fail{for(File r:roots()){String b=r.getCanonicalPath();if((f.getPath()+"/").startsWith(b+"/"))return new File(b);}throw new Fail("path");}
 private File item(String path)throws Fail,IOException{File f=at(path);if(f.equals(root(f)))throw new Fail("path");if(!f.exists())throw new Fail("missing");return f;}

 /* ---------- lista ---------- */
 private static JSONObject row(File f)throws JSONException{boolean d=f.isDirectory();return new JSONObject().put("n",f.getName()).put("d",d).put("s",d?-1:f.length()).put("t",f.lastModified());}
 JSONArray list(String path)throws Exception{
  File[] all=at(path).listFiles();if(all==null)throw new Fail("access");
  JSONArray out=new JSONArray();for(File f:all)if(!f.getName().equals(TRASH))out.put(row(f));return out;
 }
 JSONArray search(String path,String query,Tell tell)throws Exception{
  String q=query.trim().toLowerCase(Locale.ROOT);JSONArray out=new JSONArray();if(q.isEmpty())return out;
  Deque<File> todo=new ArrayDeque<>();todo.add(at(path));stop=false;
  while(!todo.isEmpty()&&!stop&&out.length()<500){
   File d=todo.poll();File[] all=d.listFiles();if(all==null)continue;tell.step(d.getName(),0,0);
   for(File f:all){
    if(f.getName().equals(TRASH))continue;
    if(f.getName().toLowerCase(Locale.ROOT).contains(q)&&out.length()<500)out.put(row(f).put("p",f.getPath()));
    if(f.isDirectory())todo.add(f);
   }
  }
  return out;
 }
 JSONObject size(JSONArray paths)throws Exception{long[] n=new long[3];for(int i=0;i<paths.length();i++)count(item(paths.getString(i)),n,false);return new JSONObject().put("bytes",n[0]).put("files",n[1]).put("dirs",n[2]);}
 private void count(File f,long[] n)throws Fail{count(f,n,true);}
 private void count(File f,long[] n,boolean canStop)throws Fail{
  if(canStop&&stop)throw new Fail("stopped");
  if(f.isDirectory()){n[2]++;File[] all=f.listFiles();if(all!=null)for(File x:all)count(x,n,canStop);}else{n[0]+=f.length();n[1]++;}
 }

 /* ---------- nazwy ---------- */
 private static String name(String n)throws Fail{
  n=n==null?"":n.trim();
  if(n.isEmpty()||n.equals(".")||n.equals("..")||n.getBytes(StandardCharsets.UTF_8).length>240||n.matches("(?s).*[/\\\\:*?\"<>|\\x00-\\x1f].*"))throw new Fail("name");
  return n;
 }
 static File free(File dir,String n){
  File f=new File(dir,n);if(!f.exists())return f;
  int dot=n.lastIndexOf('.');String b=dot>0?n.substring(0,dot):n,e=dot>0?n.substring(dot):"";
  for(int i=2;;i++){f=new File(dir,b+" ("+i+")"+e);if(!f.exists())return f;}
 }
 String mkdir(String path,String n)throws Exception{File f=new File(at(path),name(n));if(f.exists())throw new Fail("exists");if(!f.mkdir())throw new Fail("access");return f.getName();}
 String rename(String path,String n)throws Exception{
  File f=item(path),to=new File(f.getParentFile(),name(n));
  if(to.exists()&&!to.getName().equalsIgnoreCase(f.getName()))throw new Fail("exists");
  if(!f.renameTo(to))throw new Fail("access");scan(f,to);return to.getName();
 }

 /* ---------- kopiowanie i przenoszenie ---------- */
 private final class Job{long done,total,last;final Tell tell;Job(Tell t){tell=t;}
  void add(String n,long b)throws Fail{if(stop)throw new Fail("stopped");done+=b;long now=System.currentTimeMillis();if(now-last>150){last=now;tell.step(n,done,total);}}}
 int transfer(JSONArray paths,String target,boolean move,Tell tell)throws Exception{
  File dir=at(target);if(!dir.isDirectory())throw new Fail("path");
  List<File> src=new ArrayList<>();for(int i=0;i<paths.length();i++){File f=item(paths.getString(i));if(f.isDirectory()&&(dir.getPath()+"/").startsWith(f.getPath()+"/"))throw new Fail("into");src.add(f);}
  stop=false;Job job=new Job(tell);int n=0;List<File> copy=new ArrayList<>();
  for(File f:src){
   if(move&&dir.equals(f.getParentFile())){n++;continue;}
   if(move){File to=free(dir,f.getName());if(f.renameTo(to)){scan(f,to);n++;continue;}} // to samo miejsce: od razu
   copy.add(f);
  }
  long[] sum=new long[3];for(File f:copy)count(f,sum);job.total=sum[0];
  if(sum[0]>dir.getUsableSpace())throw new Fail("space");
  for(File f:copy){File to=free(dir,f.getName());try{copy(f,to,job);}catch(Exception e){erase(to);throw e;}if(move)erase(f);scan(f,to);n++;}
  return n;
 }
 private void copy(File from,File to,Job job)throws Exception{
  if(from.isDirectory()){
   if(!to.mkdir())throw new Fail("access");File[] all=from.listFiles();if(all==null)throw new Fail("access");
   for(File f:all)copy(f,new File(to,f.getName()),job);
  }else{
   File part=new File(to.getParentFile(),to.getName()+".paker-czesc");
   try{
    try(InputStream in=new FileInputStream(from);FileOutputStream out=new FileOutputStream(part)){byte[] b=new byte[1<<18];int k;while((k=in.read(b))>0){out.write(b,0,k);job.add(from.getName(),k);}out.getFD().sync();}
    if(part.length()!=from.length())throw new Fail("changed");
    if(!part.renameTo(to))throw new Fail("access");
   }finally{if(part.exists())part.delete();}
  }
  to.setLastModified(from.lastModified());
 }
 private static void erase(File f){if(f.isDirectory()){File[] all=f.listFiles();if(all!=null)for(File x:all)erase(x);}f.delete();}
 private void scan(File... files){List<String> p=new ArrayList<>();for(File f:files){p.add(f.getPath());if(f.isDirectory()){File[] all=f.listFiles();if(all!=null)for(int i=0;i<Math.min(all.length,300);i++)p.add(all[i].getPath());}}MediaScannerConnection.scanFile(context,p.toArray(new String[0]),null,null);}

 /* ---------- kosz: na tym samym nośniku, z zapisanym miejscem pochodzenia ---------- */
 int remove(JSONArray paths)throws Exception{
  int n=0;
  for(int i=0;i<paths.length();i++){
   File f=item(paths.getString(i)),bin=new File(root(f),TRASH);
   if(!bin.isDirectory()&&!bin.mkdir())throw new Fail("access");
   File quiet=new File(bin,".nomedia");if(!quiet.exists())quiet.createNewFile();
   File box=new File(bin,System.currentTimeMillis()+"-"+UUID.randomUUID().toString().substring(0,8));if(!box.mkdir())throw new Fail("access");
   try(FileOutputStream out=new FileOutputStream(new File(box,FROM))){out.write(f.getPath().getBytes(StandardCharsets.UTF_8));}
   File in=new File(box,"plik");if(!in.mkdir()||!f.renameTo(new File(in,f.getName()))){erase(box);throw new Fail("access");}
   MediaScannerConnection.scanFile(context,new String[]{f.getPath()},null,null);n++;
  }
  return n;
 }
 private static File inside(File box){File[] a=new File(box,"plik").listFiles();return a==null||a.length!=1?null:a[0];}
 private static String origin(File box){try(DataInputStream in=new DataInputStream(new FileInputStream(new File(box,FROM)))){byte[] b=new byte[(int)Math.min(8192,new File(box,FROM).length())];in.readFully(b);return new String(b,StandardCharsets.UTF_8);}catch(IOException e){return "";}}
 JSONArray trash()throws JSONException{
  JSONArray out=new JSONArray();
  for(File r:roots()){File[] all=new File(r,TRASH).listFiles();if(all==null)continue;for(File box:all){File f=box.isDirectory()?inside(box):null;if(f==null)continue;out.put(row(f).put("t",box.lastModified()).put("p",box.getPath()).put("from",origin(box)));}}
  return out;
 }
 private File box(String path)throws Fail,IOException{File b=at(path);if(!b.isDirectory()||!TRASH.equals(b.getParentFile().getName()))throw new Fail("path");return b;}
 int restore(JSONArray boxes)throws Exception{
  int n=0;for(int i=0;i<boxes.length();i++){File b=box(boxes.getString(i)),f=inside(b);if(f==null)throw new Fail("missing");File to=at(origin(b)),dir=to.getParentFile();if(!dir.isDirectory()&&!dir.mkdirs())throw new Fail("access");File out=free(dir,to.getName());if(!f.renameTo(out))throw new Fail("access");erase(b);scan(out);n++;}
  return n;
 }
 int erase(JSONArray boxes)throws Exception{int n=0;for(int i=0;i<boxes.length();i++){erase(box(boxes.getString(i)));n++;}return n;}

 /* ---------- ZIP ---------- */
 String zip(JSONArray paths,String target,String n,Tell tell)throws Exception{
  File dir=at(target);n=name(n);if(!n.toLowerCase(Locale.ROOT).endsWith(".zip"))n+=".zip";File out=free(dir,n),part=new File(dir,out.getName()+".paker-czesc");
  stop=false;Job job=new Job(tell);long[] sum=new long[3];List<File> src=new ArrayList<>();for(int i=0;i<paths.length();i++){File f=item(paths.getString(i));src.add(f);count(f,sum);}job.total=sum[0];
  try{
   try(ZipOutputStream z=new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(part)))){for(File f:src)pack(z,f,f.getName(),job);}
   if(!part.renameTo(out))throw new Fail("access");
  }finally{if(part.exists())part.delete();}
  scan(out);return out.getName();
 }
 private void pack(ZipOutputStream z,File f,String rel,Job job)throws Exception{
  ZipEntry e=new ZipEntry(f.isDirectory()?rel+"/":rel);e.setTime(f.lastModified());z.putNextEntry(e);
  if(!f.isDirectory())try(InputStream in=new FileInputStream(f)){byte[] b=new byte[1<<16];int k;while((k=in.read(b))>0){z.write(b,0,k);job.add(f.getName(),k);}}
  z.closeEntry();
  if(f.isDirectory()){File[] all=f.listFiles();if(all!=null)for(File x:all)pack(z,x,rel+"/"+x.getName(),job);}
 }
 String unzip(String path,Tell tell)throws Exception{
  File f=item(path);String n=f.getName();int dot=n.lastIndexOf('.');File dir=free(f.getParentFile(),dot>0?n.substring(0,dot):n+" - ZIP");
  stop=false;Job job=new Job(tell);
  try(ZipFile z=new ZipFile(f)){
   for(Enumeration<? extends ZipEntry> e=z.entries();e.hasMoreElements();)job.total+=Math.max(0,e.nextElement().getSize());
   if(job.total>f.getParentFile().getUsableSpace())throw new Fail("space");
   if(!dir.mkdir())throw new Fail("access");String base=dir.getCanonicalPath()+"/";long room=dir.getUsableSpace();
   for(Enumeration<? extends ZipEntry> en=z.entries();en.hasMoreElements();){
    ZipEntry e=en.nextElement();File to=new File(dir,e.getName());
    if(!(to.getCanonicalPath()+"/").startsWith(base))throw new Fail("archive"); // plik próbuje wyjść poza folder
    if(e.isDirectory()){to.mkdirs();continue;}
    to.getParentFile().mkdirs();if(to.exists())to=free(to.getParentFile(),to.getName());
    try(InputStream in=z.getInputStream(e);OutputStream out=new FileOutputStream(to)){byte[] b=new byte[1<<16];int k;while((k=in.read(b))>0){out.write(b,0,k);job.add(to.getName(),k);if(job.done>room)throw new Fail("space");}}
    if(e.getTime()>0)to.setLastModified(e.getTime());
   }
  }catch(ZipException|IllegalArgumentException e){erase(dir);throw new Fail("archive");}catch(Exception e){erase(dir);throw e;}
  scan(dir);return dir.getName();
 }

 /* ---------- miniatury ---------- */
 String thumb(String path)throws Exception{
  File f=item(path);String x=f.getName().toLowerCase(Locale.ROOT);Bitmap b=null;int max=160;
  if(x.matches(".*\\.(jpe?g|png|webp|gif|bmp|heic|heif)")){
   BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;BitmapFactory.decodeFile(f.getPath(),o);
   int s=1;while(Math.min(o.outWidth,o.outHeight)/(s*2)>=max)s*=2;o=new BitmapFactory.Options();o.inSampleSize=s;b=BitmapFactory.decodeFile(f.getPath(),o);
   if(b!=null&&x.matches(".*\\.jpe?g")){int turn=new android.media.ExifInterface(f.getPath()).getAttributeInt("Orientation",1),deg=turn==6?90:turn==3?180:turn==8?270:0;if(deg>0){android.graphics.Matrix m=new android.graphics.Matrix();m.postRotate(deg);b=Bitmap.createBitmap(b,0,0,b.getWidth(),b.getHeight(),m,true);}}
  }else if(x.matches(".*\\.(mp4|mkv|webm|3gp|mov|avi)")){MediaMetadataRetriever r=new MediaMetadataRetriever();try{r.setDataSource(f.getPath());b=r.getFrameAtTime(1_000_000);}finally{try{r.release();}catch(Exception e){/* już zamknięty */}}}
  else if(x.endsWith(".apk")){android.content.pm.PackageManager pm=context.getPackageManager();android.content.pm.PackageInfo i=pm.getPackageArchiveInfo(f.getPath(),0);if(i!=null&&i.applicationInfo!=null){i.applicationInfo.sourceDir=i.applicationInfo.publicSourceDir=f.getPath();android.graphics.drawable.Drawable d=i.applicationInfo.loadIcon(pm);b=Bitmap.createBitmap(96,96,Bitmap.Config.ARGB_8888);d.setBounds(0,0,96,96);d.draw(new android.graphics.Canvas(b));}}
  if(b==null)return "";
  float k=(float)max/Math.min(b.getWidth(),b.getHeight());if(k<1)b=Bitmap.createScaledBitmap(b,Math.max(1,Math.round(b.getWidth()*k)),Math.max(1,Math.round(b.getHeight()*k)),true);
  boolean png=b.hasAlpha();ByteArrayOutputStream out=new ByteArrayOutputStream();b.compress(png?Bitmap.CompressFormat.PNG:Bitmap.CompressFormat.JPEG,78,out);
  return "data:image/"+(png?"png":"jpeg")+";base64,"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);
 }
}
