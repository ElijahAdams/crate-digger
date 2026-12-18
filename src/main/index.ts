import { app, shell, BrowserWindow } from 'electron';
import { join } from 'path';
import { electronApp, optimizer, is } from '@electron-toolkit/utils';
import icon from '../../resources/icon.png?asset';
import { openDb } from '../core/store';
import { registerIpc } from './ipc';
import { handleCoverRequests, registerCoverScheme } from './covers';
import { loadApiKey } from './settings';
import { setApiKey } from '../core/llm';

registerCoverScheme();

// Kept here so IPC handlers can parent dialogs to it. null until created, or after it closes.
let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    title: 'Crate Digger',
    width: 1100,
    height: 760,
    // Small minimums so it can sit as a narrow sidebar or a short strip next to DJ software
    minWidth: 260,
    minHeight: 260,
    backgroundColor: '#0d0e12', // matches the app, so no white flash while loading
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  });

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show();
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: 'deny' };
  });

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.cratedigger.app');

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window);
  });

  // The db lives in the app's data folder (~/Library/Application Support/crate-digger on Mac),
  // not the project folder, so the packaged app can write to it.
  const db = openDb(join(app.getPath('userData'), 'crate.db'));
  console.log('Library db:', join(app.getPath('userData'), 'crate.db'));
  registerIpc(db, () => mainWindow);
  handleCoverRequests(db);
  setApiKey(loadApiKey()); // the saved key, if the user entered one

  createWindow();

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
