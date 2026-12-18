/**
 * IPC handlers: the main process's side of the bridge to the UI.
 *
 * How Electron is split:
 * - main (this folder) is Node. It can open files, the db, dialogs, and call the model.
 * - renderer (React) is a web page. For safety it has no Node access at all.
 * - preload is a tiny script that runs before the page and passes messages between them.
 *
 * The pattern used here is request/response ("invoke/handle"):
 *   renderer:  await window.crate.getTracks()        (exposed by src/preload/index.ts)
 *   preload:   ipcRenderer.invoke('tracks:all')      sends a named message to main
 *   main:      ipcMain.handle('tracks:all', fn)      runs fn, and its return value is sent back
 *
 * Rules worth knowing:
 * - Arguments and return values are copied (structured clone), so send plain data:
 *   objects, arrays, strings, numbers. No class instances, functions, or db handles.
 * - The renderer is untrusted (it shows track titles from files, which could contain anything),
 *   so main never runs a SQL string or a path the UI sends without checking it.
 * - A handler that throws rejects the renderer's promise with the error message.
 */
import { dialog, ipcMain, type BrowserWindow } from 'electron';
import type { DatabaseSync } from 'node:sqlite';
import { getAllTracks, getTrack, updateTrack } from '../core/store';
import { scanFolder } from '../core/scan';
import { filterCandidates, rankCandidates, toPercentiles } from '../core/recommend';
import { getSuggestions } from '../core/suggest';
import type { SuggestionResult, Track } from '../core/types';
import { setApiKey } from '../core/llm';
import { loadApiKey, saveApiKey } from './settings';
import { styleText } from 'node:util';

/**
 * Registers every handler. Call once from app.whenReady(), after the db is open.
 * @param db - The open library database. It lives in main only and never crosses the bridge.
 * @param getWindow - Returns the main window, used as the parent of the folder dialog.
 */
export function registerIpc(db: DatabaseSync, getWindow: () => BrowserWindow | null): void {
  // Opens the native macOS folder picker. Returns the chosen path, or null if cancelled.
  ipcMain.handle('library:pick-folder', async (): Promise<string | null> => {
    const window = getWindow();
    const options = { title: 'Choose your music folder', properties: ['openDirectory' as const] };
    const result = window
      ? await dialog.showOpenDialog(window, options)
      : await dialog.showOpenDialog(options);
    const path = result.canceled ? null : result.filePaths[0];
    console.log(styleText('dim', `Selected folder for music ${path}`));
    return path;
  });

  // Scans a folder into the db, then returns the full library so the UI can refresh.
  // While it runs, it pushes 'library:scan-progress' messages to the window that asked.
  // invoke/handle only answers once, so updates use send/on instead: a one-way message.
  ipcMain.handle('library:scan', async (event, folder: string): Promise<Track[]> => {
    if (typeof folder !== 'string' || folder.length === 0) throw new Error('No folder given');
    await scanFolder(db, folder, (done, total) => {
      event.sender.send('library:scan-progress', done, total);
    });
    return getAllTracks(db);
  });

  // The whole library, for the search box. 192 tracks is tiny; fine to send in one go.
  ipcMain.handle('tracks:all', (): Track[] => getAllTracks(db));

  // The same pipeline as src/cli/next.ts, but the UI sends ids instead of titles.
  // `_event` is info about the sender; we don't need it, so it's prefixed with _.
  ipcMain.handle(
    'suggest:get',
    async (
      _event,
      currentId: string,
      playedIds: string[],
      vibe?: string
    ): Promise<SuggestionResult> => {
      const current = getTrack(db, currentId);
      if (!current) throw new Error(`Track not found: ${currentId}`);

      const library = getAllTracks(db);
      // A Set can't cross the bridge as nicely as an array, so the UI sends string[]
      const filtered = filterCandidates(library, current, new Set(playedIds));
      const ranked = rankCandidates(filtered, current);
      return getSuggestions(current, ranked, toPercentiles(library), vibe);
    }
  );

  // Whether the user has saved an API key. Answers true/false only: the key never goes back to the page.
  ipcMain.handle('settings:has-key', (): boolean => loadApiKey() !== undefined);

  // Saves a new key (encrypted) and switches the model client to it right away.
  ipcMain.handle('settings:set-key', (_event, key: string): void => {
    if (typeof key !== 'string' || !key.trim()) throw new Error('Empty API key');
    saveApiKey(key);
    setApiKey(key.trim());
  });

  ipcMain.handle(
    'track:update',
    async (_event, id: string, description: string): Promise<Track> => {
      updateTrack(db, id, { description });
      const updatedTrack = getTrack(db, id);
      if (!updatedTrack) throw new Error(`Updated Track not found: ${id}`);
      return updatedTrack;
    }
  );
}
