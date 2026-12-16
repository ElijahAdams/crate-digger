import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join, parse } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseFile } from 'music-metadata';
import { hasTrack, upsertTrack } from './store';

import { decode, songAnalysis } from './analyze';
import type { Track } from './types';

/**
 * Scans for audio files inside a folder.
 * @param folder - the folder to scan for audio files.
 * @returns A list of files including the files path.
 */
export function findAudioFiles(folder: string): string[] {
  const files = readdirSync(folder, { withFileTypes: true, recursive: true });
  const allowedFileTypes = ['mp3', 'wav', 'flac', 'm4a', 'aiff'];
  const audioFiles = files
    .filter((f) => {
      const fileType = f.name.split('.').at(-1) ?? '';
      return f.isFile() && allowedFileTypes.includes(fileType.toLowerCase());
    })
    .map((f) => {
      // f.name is only the file name; parentPath is the folder it is in (including subfolders)
      return join(f.parentPath, f.name);
    });
  return audioFiles;
}

/**
 * Makes a stable track id from a file path, so the same file always gets the same id.
 * @param path - Full path to the audio file.
 * @returns A SHA-1 hex hash of the path.
 */
export function makeId(path: string): string {
  return createHash('sha1').update(path).digest('hex');
}

/**
 * Reads artist and title from the file's tags. Falls back to the file name for
 * the title when tags are missing or unreadable.
 * @param path - Full path to the audio file.
 * @returns The artist (empty if unknown) and title.
 */
export async function readTags(path: string): Promise<{ artist: string; title: string }> {
  const fallbackTitle = parse(path).name;
  try {
    const { common } = await parseFile(path, { skipCovers: true });
    return { artist: common.artist ?? '', title: common.title ?? fallbackTitle };
  } catch {
    return { artist: '', title: fallbackTitle };
  }
}

/**
 * Finds every audio file in a folder (including subfolders), analyzes the ones
 * not already in the db, and saves them. Files that fail are logged and skipped.
 * @param db - Open database from openDb.
 * @param path - Folder to scan.
 * @param onProgress - Optional; called after each file (skipped, saved or failed) with files done and total.
 */
export async function scanFolder(
  db: DatabaseSync,
  path: string,
  onProgress?: (done: number, total: number) => void
): Promise<void> {
  const songFiles = findAudioFiles(path);
  // for...of instead of forEach so each await finishes before the next file
  for (const [i, sf] of songFiles.entries()) {
    const id = makeId(sf);
    const progress = `[${i + 1}/${songFiles.length}]`;
    if (hasTrack(db, id)) {
      console.log(`${progress} skipped ${parse(sf).name} already recorded`);
      onProgress?.(i + 1, songFiles.length);
      continue;
    }
    try {
      const { artist, title } = await readTags(sf);
      const sample = decode(sf);
      const songdetails = songAnalysis(sample);

      const track: Track = {
        id,
        path: sf,
        artist,
        title,
        description: '',
        durationSec: sample.length / 44100,
        bpm: songdetails.bpm,
        bpmConfidence: songdetails.bpmConfidence,
        key: songdetails.camelotKey,
        keyStrength: songdetails.keyStrength,
        source: 'analysis',
        energy: songdetails.energy,
        danceability: songdetails.danceability,
        brightness: songdetails.brightness
      };
      upsertTrack(db, track);
      console.log(
        `${progress} recorded ${artist || 'Unknown'} - ${title} with Camelot key: ${songdetails.camelotKey}`
      );
    } catch (e) {
      console.log(`${progress} ${parse(sf).name} could not be recorded`, e);
    }
    onProgress?.(i + 1, songFiles.length);
  }
}
