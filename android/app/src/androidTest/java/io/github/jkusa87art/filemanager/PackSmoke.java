package io.github.jkusa87art.filemanager;

import android.accessibilityservice.AccessibilityServiceInfo;
import android.app.Activity;
import android.app.Instrumentation;
import android.app.UiAutomation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.ViewGroup;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import android.webkit.WebView;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

// Debug instrumentation only. Uses the actual WebView, bridge and system document picker.
public final class PackSmoke extends Instrumentation {
 private WebView web;
 private boolean initialLoad=true;
 @Override public void onCreate(Bundle args) {super.onCreate(args); start();}
 private String js(String expression) throws Exception {
  CountDownLatch done=new CountDownLatch(1);
  AtomicReference<String> result=new AtomicReference<>();
  runOnMainSync(()->web.evaluateJavascript(expression,value->{result.set(value);done.countDown();}));
  if(!done.await(initialLoad?35:8,TimeUnit.SECONDS))throw new AssertionError("WebView timeout: "+expression);
  return result.get();
 }
 private void expect(String expression) throws Exception {
  long until=SystemClock.uptimeMillis()+30000;
  while(SystemClock.uptimeMillis()<until){
   if("true".equals(js(expression)))return;
   SystemClock.sleep(300);
  }
  throw new AssertionError("Missing state: "+expression+" / "+js("document.body.innerText.slice(0,320)"));
 }
 private void click(String id)throws Exception{js("document.getElementById('"+id+"').click()");}
 // The keyboard may be the active window. Only operate on the system document
 // picker, in this disposable instrumentation test, with our own fixture name.
 private static boolean picker(AccessibilityNodeInfo root){
  if(root==null)return false;
  String pkg=String.valueOf(root.getPackageName());
  return "com.android.documentsui".equals(pkg)||"com.google.android.documentsui".equals(pkg);
 }
 private static boolean saveButton(AccessibilityNodeInfo node){
  if(node==null)return false;
  if(node.isVisibleToUser()&&node.isEnabled()&&node.isClickable()
    &&"Save".equalsIgnoreCase(String.valueOf(node.getText()))
    &&node.performAction(AccessibilityNodeInfo.ACTION_CLICK))return true;
  for(int n=0;n<node.getChildCount();n++)if(saveButton(node.getChild(n)))return true;
  return false;
 }
 private void saveDocument()throws Exception{
  UiAutomation ui=getUiAutomation();
  AccessibilityServiceInfo info=ui.getServiceInfo();
  int original=info.flags;
  boolean sawPicker=false,sawName=false;
  try{
   info.flags|=AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS;
   ui.setServiceInfo(info);
   long until=SystemClock.uptimeMillis()+45000;
   while(SystemClock.uptimeMillis()<until){
    for(AccessibilityWindowInfo window:ui.getWindows()){
     if(window.getType()!=AccessibilityWindowInfo.TYPE_APPLICATION)continue;
     AccessibilityNodeInfo root=window.getRoot();
     if(!picker(root))continue;
     sawPicker=true;
     if(root.findAccessibilityNodeInfosByText("Paker.pakerpack").isEmpty())continue;
     sawName=true;
     if(saveButton(root))return;
    }
    SystemClock.sleep(350);
   }
   throw new AssertionError("System save button missing; DocumentsUI="+sawPicker+
     ", expected filename="+sawName+", pending confirmation="+js("document.getElementById('actionDialog').open")+
     ", status="+js("document.getElementById('packStatus').textContent"));
  }finally{info.flags=original;ui.setServiceInfo(info);}
 }
 @Override public void onStart(){
  Bundle out=new Bundle();
  try{
   Intent start=new Intent(getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
   Activity activity=startActivitySync(start);
   runOnMainSync(()->web=(WebView)((ViewGroup)((ViewGroup)activity.findViewById(android.R.id.content)).getChildAt(0)).getChildAt(0));
   expect("document.readyState==='complete' && typeof window.pakerBack==='function' && !!document.getElementById('packOpen').textContent");
   initialLoad=false;
   expect("!!document.getElementById('paker-settings') && !!document.getElementById('paker-ad')");
   expect("document.querySelectorAll('.logo img').length===2 && Array.from(document.querySelectorAll('.logo img')).every(im=>im.complete && im.naturalWidth===256)");
   expect("document.getElementById('taskLearning').getAttribute('aria-pressed')==='false'");
   click("ai");click("packOpen");
   expect("document.getElementById('packDialog').open && document.getElementById('packSave').disabled");
   expect("window.pakerBack() && !document.getElementById('packDialog').open");
   click("packOpen");
   expect("!!document.querySelector('#packList input[value=office]') && !document.querySelector('#packList input[value=partition-tools]')");
   js("document.querySelector('#packList input[value=office]').click()");
   click("packSave");expect("document.getElementById('actionDialog').open");click("approve");
   expect("!document.getElementById('actionDialog').open && document.getElementById('actionDialog').returnValue==='ok'");
   saveDocument();
   expect("document.getElementById('packStatus').textContent==='Pack saved.'");
   expect("!JSON.stringify(localStorage).includes('office')");
   out.putString("result","PACK_SMOKE_PASS");
   finish(Activity.RESULT_OK,out);
  }catch(Throwable failure){
   out.putString("failure",android.util.Log.getStackTraceString(failure));
   finish(Activity.RESULT_CANCELED,out);
  }
 }
}
