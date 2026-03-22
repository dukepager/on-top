const { contextBridge, ipcRenderer, webUtils } = require("electron");

contextBridge.exposeInMainWorld("nook", {
  getFilePath:     (file)         => webUtils.getPathForFile(file),
  spotifyCmd:      (cmd)          => ipcRenderer.invoke("spotify-cmd", cmd),
  saveToDownloads: (srcPath, name)=> ipcRenderer.invoke("save-to-downloads", { srcPath, name }),
  airdropFile:     (srcPath)      => ipcRenderer.invoke("airdrop-file", { srcPath }),
  minimize:        ()             => ipcRenderer.send("minimize-window"),
  expand:          ()             => ipcRenderer.send("expand-window"),
  close:           ()             => ipcRenderer.send("close-window"),
});
