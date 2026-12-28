const {contextBridge,ipcRenderer,webUtils}=require('electron');
contextBridge.exposeInMainWorld('fm',{call:(method,...args)=>ipcRenderer.invoke('fm',method,args),on:cb=>ipcRenderer.on('fm',(_e,m)=>cb(m)),pathOf:f=>webUtils?webUtils.getPathForFile(f):f.path});
