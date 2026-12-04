const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('islandAPI', {
  setHovering: (hovering) => ipcRenderer.send('island:hover', hovering),
  moveBy: (dx, dy) => ipcRenderer.send('island:move', { dx, dy }),
  quit: () => ipcRenderer.send('island:quit'),
  openDevTools: () => ipcRenderer.send('island:devtools')
});
