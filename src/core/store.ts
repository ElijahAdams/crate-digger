import { DatabaseSync, SQLOutputValue } from 'node:sqlite';
import type { Track } from './types';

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
      analyzed_at TEXT,
      energy REAL,
      danceability REAL,
      brightness REAL
    );
  `);
  return db;
}

/**
 * Inserts a track, or updates it if the id already exists.
 * Rows edited by the user (source = 'user') are never overwritten.
 * @param db - Open database from openDb.
 * @param track - Track to save.
 */
export function upsertTrack(db: DatabaseSync, track: Track): void {
  const stmt = db.prepare(`
    INSERT INTO tracks (
      id, path, artist, title, description, duration_sec,
      bpm, bpm_confidence, camelot_key, key_strength,
      source, energy, danceability, brightness, analyzed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      path = excluded.path,
      artist = excluded.artist,
      title = excluded.title,
      description = excluded.description,
      duration_sec = excluded.duration_sec,
      bpm = excluded.bpm,
      bpm_confidence = excluded.bpm_confidence,
      camelot_key = excluded.camelot_key,
      key_strength = excluded.key_strength,
      analyzed_at = excluded.analyzed_at,
      energy = excluded.energy,
      danceability = excluded.danceability,
      brightness = excluded.brightness
    WHERE tracks.source != 'user'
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
    track.energy ?? null,
    track.danceability ?? null,
    track.brightness ?? null,
    new Date().toISOString()
  );
}

/**
 * Convert a db track row into a Track object.
 * @param row - a db row representing a track
 * @returns track based on the db row
 */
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
    bpmConfidence: row.bpm_confidence,
    energy: row.energy,
    danceability: row.danceability,
    brightness: row.brightness
  };
}

/**
 * Retrieves a track from the db.
 * @param db - Open database from openDb.
 * @param id - The id of the track
 * @returns the track object for the song
 */
export function getTrack(db: DatabaseSync, id: string): Track | undefined {
  const row: Record<string, SQLOutputValue> | undefined = db
    .prepare('SELECT * FROM tracks WHERE id = ?')
    .get(id);
  return row ? rowToTrack(row) : undefined;
}

/**
 * Checks if the track exists in the db.
 * @param db - Open database from openDb.
 * @param id - The id of the track
 * @returns true if the track exists.
 */
export function hasTrack(db: DatabaseSync, id: string): boolean {
  return getTrack(db, id) !== undefined;
}

/**
 * Retrieves every track in the db.
 * @param db - Open database from openDb.
 * @returns All tracks, or an empty array if there are none.
 */
export function getAllTracks(db: DatabaseSync): Track[] {
  // .all() always returns an array (empty when there are no rows), never undefined
  const rows: Record<string, SQLOutputValue>[] = db.prepare('SELECT * FROM tracks').all();
  return rows.map(rowToTrack);
}

/**
 * Finds tracks whose title contains the query (case-insensitive).
 * @param db - Open database from openDb.
 * @param query - Part of a title, e.g. "gold rings".
 * @returns Matching tracks, or an empty array if none match.
 */
export function findTrackByTitle(db: DatabaseSync, query: string): Track[] {
  // % on both sides means "contains"; without them LIKE only matches the exact title
  const rows: Record<string, SQLOutputValue>[] = db
    .prepare('SELECT * FROM tracks WHERE title LIKE ?')
    .all(`%${query.trim()}%`);
  return rows.map(rowToTrack);
}

/**
 * Saves the user's edits to a track and marks it as user-edited (source = 'user'),
 * so rescans never overwrite it (upsertTrack skips user rows).
 * @param db - Open database from openDb.
 * @param id - The id of the track to change.
 * @param edits - The fields to change. Only description for now.
 */
export function updateTrack(db: DatabaseSync, id: string, edits: { description: string }): void {
  // Placeholders (?) are filled in order: description, then id. Never build SQL with ${...}.
  db.prepare("UPDATE tracks SET description = ?, source = 'user' WHERE id = ?").run(
    edits.description,
    id
  );
}
