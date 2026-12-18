/**
 * Preload script: runs before the React page loads, with access to a small part of Electron.
 *
 * Its only job is to expose a safe, typed API on `window.crate`. Each method sends a named
 * message to the main process (handled in src/main/ipc.ts) and returns its answer as a promise.
 * React calls `window.crate.getTracks()` and never sees ipcRenderer, Node, or the db.
 *
 * Why not expose ipcRenderer itself? Then any script in the page could send any message.
 * A fixed list of methods means the UI can only do these few things.
 */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { CrateApi } from './index.d';

const crate: CrateApi = {
  pickFolder: () => ipcRenderer.invoke('library:pick-folder'),
  scanFolder: (folder) => ipcRenderer.invoke('library:scan', folder),
  onScanProgress: (callback) => {
    // Wrap the callback so React never receives the Electron event object.
    const listener = (_event: IpcRendererEvent, done: number, total: number): void =>
      callback(done, total);
    ipcRenderer.on('library:scan-progress', listener);
    return () => ipcRenderer.removeListener('library:scan-progress', listener);
  },
  getTracks: () => ipcRenderer.invoke('tracks:all'),
  hasApiKey: () => ipcRenderer.invoke('settings:has-key'),
  setApiKey: (key) => ipcRenderer.invoke('settings:set-key', key),
  getSuggestions: (currentId, playedIds, vibe) =>
    ipcRenderer.invoke('suggest:get', currentId, playedIds, vibe),
  updateTrack: (id, description) => ipcRenderer.invoke('track:update', id, description)
};

// contextBridge copies `crate` into the page's isolated world as window.crate.
// Context isolation is on by default in Electron, so this is the supported way to share it.
contextBridge.exposeInMainWorld('crate', crate);
