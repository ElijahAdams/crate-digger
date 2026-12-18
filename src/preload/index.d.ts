import type { SuggestionResult, Track } from '../core/types';

/** The API the preload script exposes to React as window.crate. Each call goes to the main process. */
export interface CrateApi {
  /** Opens the native folder picker. Resolves to the chosen folder, or null if cancelled. */
  pickFolder(): Promise<string | null>;
  /** Scans a folder into the library (new files only) and resolves to the full library. */
  scanFolder(folder: string): Promise<Track[]>;
  /**
   * Listens for progress while a scan runs.
   * @returns A function that stops listening. Call it on cleanup.
   */
  onScanProgress(callback: (done: number, total: number) => void): () => void;
  /** Every track in the library. */
  getTracks(): Promise<Track[]>;
  /** Whether an API key has been saved in the app. */
  hasApiKey(): Promise<boolean>;
  /** Saves the user's Anthropic API key (encrypted) and starts using it. */
  setApiKey(key: string): Promise<void>;
  /**
   * Suggests the next tracks after the current one.
   * @param currentId - Id of the track playing now.
   * @param playedIds - Ids already played this session; they are never suggested.
   * @param vibe - Optional steering text, e.g. "go darker".
   */
  getSuggestions(currentId: string, playedIds: string[], vibe?: string): Promise<SuggestionResult>;
  /**
   * Updates a track
   * @param id - Id of the track to update
   * @param description - Description to add to the track
   */
  updateTrack(id: string, description: string): Promise<Track>;
}

declare global {
  interface Window {
    crate: CrateApi;
  }
}
