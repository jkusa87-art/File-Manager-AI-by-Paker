package io.github.jkusa87art.filemanager;

import java.io.*;
import java.net.URLDecoder;
import java.text.SimpleDateFormat;
import java.util.*;
import java.util.concurrent.TimeUnit;
import okhttp3.*;
import okio.BufferedSink;
import org.w3c.dom.*;

/** Folder w chmurze przez WebDAV (Koofr z Dyskiem Google, OneDrive i Dropboxem, Nextcloud, pCloud, NAS…). Bez zależności od Androida, żeby dało się go sprawdzić na komputerze. */
final class Dav {
 static final class Item { String name; boolean dir; long size=-1,time; }
 static final class Fail extends Exception { final String code; Fail(String c){super(c);code=c;} }
 interface Count { void add(long bytes)throws Exception; }
 private static final OkHttpClient NET=new OkHttpClient.Builder().connectTimeout(20,TimeUnit.SECONDS).readTimeout(90,TimeUnit.SECONDS).writeTimeout(90,TimeUnit.SECONDS).build();
 private static final MediaType XML=MediaType.parse("application/xml; charset=utf-8"),BIN=MediaType.parse("application/octet-stream");
 private static final String ASK="<?xml version=\"1.0\"?><d:propfind xmlns:d=\"DAV:\"><d:prop><d:resourcetype/><d:getcontentlength/><d:getlastmodified/></d:prop></d:propfind>";
 private final HttpUrl base; private final String auth;

 Dav(String url,String user,String pass)throws Fail{
  HttpUrl u=HttpUrl.parse(url.trim());if(u==null)throw new Fail("address");
  if(!u.isHttps()&&!local(u.host()))throw new Fail("address"); // hasło bez szyfrowania tylko w sieci domowej
  base=u.newBuilder().query(null).fragment(null).build();auth=Credentials.basic(user,pass,java.nio.charset.StandardCharsets.UTF_8);
 }
 static boolean local(String h){return h.equals("localhost")||h.endsWith(".local")||!h.contains(".")||h.matches("(10|127|192\\.168|172\\.(1[6-9]|2\\d|3[01]))\\.[0-9.]+");}
 private HttpUrl at(String path,boolean dir){
  HttpUrl.Builder b=base.newBuilder();List<String> s=base.pathSegments();if(!s.isEmpty()&&s.get(s.size()-1).isEmpty())b.removePathSegment(s.size()-1);
  for(String p:path.split("/"))if(!p.isEmpty())b.addPathSegment(p);if(dir)b.addPathSegment("");return b.build();
 }
 private Request.Builder ask(HttpUrl u){return new Request.Builder().url(u).header("Authorization",auth).header("User-Agent","FileManagerByPaker");}
 private static void check(Response r)throws Fail{
  int c=r.code();if(c>=200&&c<300)return;
  throw new Fail(c==401?"login":c==404?"missing":c==507||c==413?"space":c==403||c==405||c==409||c==423?"cloudno":"net");
 }
 private Response run(Request q)throws Fail{
  Response r;try{r=NET.newCall(q).execute();}catch(IOException e){throw new Fail(e.getCause() instanceof Fail?((Fail)e.getCause()).code:"net");}
  try{check(r);return r;}catch(Fail e){r.close();throw e;}
 }
 List<Item> list(String path)throws Fail{
  HttpUrl u=at(path,true);List<Item> out=new ArrayList<>();String self=clean(u.encodedPath());
  try(Response r=run(ask(u).header("Depth","1").method("PROPFIND",RequestBody.create(ASK,XML)).build())){
   if(r.code()!=207)throw new Fail("address"); // zwykła strona, nie WebDAV
   javax.xml.parsers.DocumentBuilderFactory f=javax.xml.parsers.DocumentBuilderFactory.newInstance();f.setNamespaceAware(true);f.setExpandEntityReferences(false);
   byte[] body=r.body().bytes();if(new String(body,0,Math.min(body.length,2000),"UTF-8").contains("<!DOCTYPE"))throw new Fail("net");
   NodeList all=f.newDocumentBuilder().parse(new ByteArrayInputStream(body)).getElementsByTagNameNS("DAV:","response");
   for(int i=0;i<all.getLength();i++){
    Element e=(Element)all.item(i);String h=text(e,"href");if(h==null)continue;if(h.contains("://"))h=h.substring(h.indexOf('/',h.indexOf("://")+3));
    h=clean(h);if(h.equals(self))continue;Item x=new Item();x.name=h.substring(h.lastIndexOf('/')+1);if(x.name.isEmpty())continue;
    x.dir=e.getElementsByTagNameNS("DAV:","collection").getLength()>0;String n=text(e,"getcontentlength"),t=text(e,"getlastmodified");
    try{x.size=x.dir||n==null?-1:Long.parseLong(n.trim());}catch(NumberFormatException y){/* bez rozmiaru */}
    if(t!=null)try{x.time=new SimpleDateFormat("EEE, dd MMM yyyy HH:mm:ss zzz",Locale.US).parse(t.trim()).getTime();}catch(java.text.ParseException y){/* bez daty */}
    out.add(x);
   }
  }catch(Fail e){throw e;}catch(Exception e){throw new Fail("net");}
  return out;
 }
 private static String clean(String p){try{p=URLDecoder.decode(p.replace("+","%2B"),"UTF-8");}catch(Exception e){/* zostaje */}while(p.length()>1&&p.endsWith("/"))p=p.substring(0,p.length()-1);return p;}
 private static String text(Element e,String n){NodeList l=e.getElementsByTagNameNS("DAV:",n);return l.getLength()==0?null:l.item(0).getTextContent();}

 void get(String path,File to,Count c)throws Exception{
  try(Response r=run(ask(at(path,false)).build());InputStream in=r.body().byteStream();FileOutputStream out=new FileOutputStream(to)){
   byte[] b=new byte[1<<16];int k;long n=0,want=r.body().contentLength();while((k=in.read(b))>0){out.write(b,0,k);n+=k;c.add(k);}if(want>=0&&n!=want)throw new Fail("net");
  }catch(IOException e){throw new Fail(String.valueOf(e.getMessage()).contains("ENOSPC")?"space":"net");}
 }
 void put(File from,String path,Count c)throws Exception{
  final Exception[] why=new Exception[1];
  RequestBody b=new RequestBody(){
   @Override public MediaType contentType(){return BIN;}
   @Override public long contentLength(){return from.length();}
   @Override public void writeTo(BufferedSink s)throws IOException{try(InputStream in=new FileInputStream(from)){byte[] x=new byte[1<<16];int k;while((k=in.read(x))>0){s.write(x,0,k);try{c.add(k);}catch(Exception e){why[0]=e;throw new IOException(e);}}}}
  };
  try{run(ask(at(path,false)).put(b).build()).close();}catch(Fail e){throw why[0]!=null?why[0]:e;}
 }
 void mkdir(String path)throws Fail{run(ask(at(path,true)).method("MKCOL",null).build()).close();}
 void delete(String path,boolean dir)throws Fail{run(ask(at(path,dir)).delete().build()).close();}
 void move(String from,String to,boolean dir,boolean copy)throws Fail{run(ask(at(from,dir)).header("Destination",at(to,dir).toString()).header("Overwrite","F").method(copy?"COPY":"MOVE",null).build()).close();}
}
