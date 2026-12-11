import { DatabaseSync, SQLOutputValue } from 'node:sqlite';
import { Track } from './types';

/**
 * Opens (or creates) the SQLite database at `path` and ensures the schema exists.
 * @param path - File path, or ':memory:' for tests.
 * @returns The open database handle.
 */
export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS tracks (
      id TEXT PRIMARY KEY,
      path TEXT NOT NULL,
      artist TEXT,
      title TEXT,
      description TEXT,
      duration_sec REAL,
      bpm REAL,
      bpm_confidence REAL,
      camelot_key TEXT,
      key_strength REAL,
      source TEXT NOT NULL DEFAULT 'analysis',
      analyzed_at TEXT
    );
  `);
  return db;
}

/**
 * Inserts a track into the tracks table.
 * @param db - Open database from openDb.
 * @param track - Track to save.
 */
export function upsertTrack(db: DatabaseSync, track: Track): void {
  const stmt = db.prepare(`
    INSERT INTO tracks (
      id, path, artist, title, description, duration_sec,
      bpm, bpm_confidence, camelot_key, key_strength,
      source, analyzed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    track.id,
    track.path,
    track.artist ?? null,
    track.title ?? null,
    track.description ?? null,
    track.durationSec ?? null,
    track.bpm ?? null,
    track.bpmConfidence ?? null,
    track.key ?? null,
    track.keyStrength ?? null,
    track.source,
    new Date().toISOString()
  );
}

export function rowToTrack(row: Record<string, any>): Track {
  return {
    id: row.id,
    path: row.path,
    artist: row.artist,
    title: row.title,
    durationSec: row.duration_sec,
    description: row.description,
    source: row.source,
    bpm: row.bpm,
    key: row.camelot_key,
    keyStrength: row.key_strength,
    bpmConfidence: row.bpm_confidence
  };
}

export function getTrack(db: DatabaseSync, id: string): Track | undefined {
  const row: Record<string, SQLOutputValue> | undefined = db
    .prepare('SELECT * from tracks where id = ?')
    .get(id);
  return row ? rowToTrack(row) : undefined;
}

export function hasTrack(db: DatabaseSync, id: string): boolean {
  return getTrack(db, id) !== undefined;
}
