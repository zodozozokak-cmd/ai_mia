const { app, BrowserWindow, ipcMain, screen, globalShortcut } = require('electron');
const path = require('path');

const WIN_W = 560;
const WIN_H = 460;

let win = null;

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();

  win = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
    x: Math.round(workArea.x + workArea.width / 2 - WIN_W / 2),
    y: workArea.y + 8,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    hasShadow: false,
    skipTaskbar: true,
    fullscreenable: false,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));

  win.setIgnoreMouseEvents(true, { forward: true });

  win.on('closed', () => { win = null; });
}

ipcMain.on('island:hover', (_event, hovering) => {
  if (!win) return;
  win.setIgnoreMouseEvents(!hovering, { forward: true });
});

ipcMain.on('island:move', (_event, { dx, dy }) => {
  if (!win) return;
  const [x, y] = win.getPosition();
  const { workArea } = screen.getPrimaryDisplay();
  const nx = Math.min(Math.max(x + dx, workArea.x - 100), workArea.x + workArea.width - 100);
  const ny = Math.min(Math.max(y + dy, workArea.y), workArea.y + workArea.height - 80);
  win.setPosition(nx, ny);
});

ipcMain.on('island:quit', () => {
  app.quit();
});

ipcMain.on('island:devtools', () => {
  if (win) win.webContents.toggleDevTools();
});

app.whenReady().then(() => {
  createWindow();

  globalShortcut.register('Alt+Shift+D', () => {
    if (!win) return;
    if (win.isVisible()) win.hide();
    else win.show();
  });

  app.on('activate', () => {
    if (!win) createWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
