package io.github.jkusa87art.filemanager;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;
import java.io.*;
import java.util.Locale;

/** Podaje innemu programowi jeden plik, który użytkownik właśnie otwiera albo udostępnia. Bez zgody (grant) nic nie jest dostępne. */
public final class OpenProvider extends ContentProvider {
 static Uri uri(Context c,File f){return new Uri.Builder().scheme("content").authority(c.getPackageName()+".pliki").path(f.getPath()).build();}
 static String mime(String name){int i=name.lastIndexOf('.');String m=i<0?null:MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substring(i+1).toLowerCase(Locale.ROOT));return m==null?"application/octet-stream":m;}
 private File file(Uri u)throws FileNotFoundException{try{String t=Cloud.temp(getContext()).getCanonicalPath()+"/",p=new File(String.valueOf(u.getPath())).getCanonicalPath();File f=p.startsWith(t)?new File(p):new Files(getContext()).at(u.getPath());if(!f.isFile())throw new FileNotFoundException();return f;}catch(FileNotFoundException e){throw e;}catch(Exception e){throw new FileNotFoundException();}}
 @Override public boolean onCreate(){return true;}
 @Override public String getType(Uri u){return mime(String.valueOf(u.getLastPathSegment()));}
 @Override public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{return ParcelFileDescriptor.open(file(u),ParcelFileDescriptor.parseMode(mode));}
 @Override public Cursor query(Uri u,String[] cols,String s,String[] a,String o){
  File f;try{f=file(u);}catch(FileNotFoundException e){return null;}
  if(cols==null)cols=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
  MatrixCursor c=new MatrixCursor(cols,1);Object[] r=new Object[cols.length];for(int i=0;i<cols.length;i++)r[i]=OpenableColumns.DISPLAY_NAME.equals(cols[i])?f.getName():OpenableColumns.SIZE.equals(cols[i])?(Object)f.length():null;c.addRow(r);return c;
 }
 @Override public Uri insert(Uri u,ContentValues v){return null;}
 @Override public int delete(Uri u,String s,String[] a){return 0;}
 @Override public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
}
