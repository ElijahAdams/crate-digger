import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join, parse } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hasTrack, upsertTrack } from './store';
import { decode } from './decode';
import { songAnalysis } from './analyze';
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
 * Finds every audio file in a folder (including subfolders), analyzes the ones
 * not already in the db, and saves them. Files that fail are logged and skipped.
 * @param db - Open database from openDb.
 * @param path - Folder to scan.
 */
export function scanFolder(db: DatabaseSync, path: string): void {
  const songFiles = findAudioFiles(path);
  songFiles.forEach((sf, i) => {
    const id = makeId(sf);
    const title = parse(sf).name;
    if (!hasTrack(db, id)) {
      try {
        const sample = decode(sf);
        const songdetails = songAnalysis(sample);

        const track: Track = {
          id,
          path: sf,
          artist: '', // TODO add artist name with music-metadata
          title,
          description: '',
          durationSec: sample.length / 44100,
          bpm: songdetails.bpm,
          bpmConfidence: songdetails.bpmConfidence,
          key: songdetails.camelotKey,
          keyStrength: songdetails.keyStrength,
          source: 'analysis'
        };
        upsertTrack(db, track);
        console.log(
          `[${i + 1}/${songFiles.length}] recorded ${title} with Camelot key: ${songdetails.camelotKey}`
        );
      } catch (e) {
        console.log(`[${i + 1}/${songFiles.length}] ${title} could not be recorded`, e);
      }
    } else {
      console.log(`[${i + 1}/${songFiles.length}] skipped ${title} already recorded`);
    }
  });
}
