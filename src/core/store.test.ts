import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, test } from 'vitest';
import { getTrack, hasTrack, openDb, updateTrack, upsertTrack } from './store';
import type { Track } from './types';

const fakeTrack: Track = {
  id: 'test-1',
  path: '/fake/song.mp3',
  artist: 'Test Artist',
  title: 'Test Song',
  description: 'A test track',
  durationSec: 180,
  bpm: 124,
  bpmConfidence: 3.2,
  key: '8A',
  keyStrength: 0.8,
  source: 'analysis',
  brightness: 1,
  danceability: 2,
  energy: 3
};

function countTracks(db: DatabaseSync): number {
  const row = db.prepare('SELECT COUNT(*) AS n FROM tracks').get() as { n: number };
  return row.n;
}

describe('store', () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = openDb(':memory:');
  });

  test('inserts a track and reads it back', () => {
    upsertTrack(db, fakeTrack);
    expect(getTrack(db, 'test-1')).toEqual(fakeTrack);
    expect(hasTrack(db, 'test-1')).toBe(true);
  });

  test('returns undefined for a missing track', () => {
    expect(getTrack(db, 'nope')).toBeUndefined();
    expect(hasTrack(db, 'nope')).toBe(false);
  });

  test('upserting the same id updates instead of duplicating', () => {
    upsertTrack(db, fakeTrack);
    upsertTrack(db, { ...fakeTrack, bpm: 128 });
    expect(getTrack(db, 'test-1')?.bpm).toBe(128);
    expect(countTracks(db)).toBe(1);
  });

  test('never overwrites a track the user edited', () => {
    upsertTrack(db, { ...fakeTrack, source: 'user' });
    upsertTrack(db, { ...fakeTrack, bpm: 128 });
    const track = getTrack(db, 'test-1');
    expect(track?.bpm).toBe(124);
    expect(track?.source).toBe('user');
  });

  test('updateTrack saves the description and survives a rescan', () => {
    upsertTrack(db, fakeTrack);
    updateTrack(db, 'test-1', { description: 'peak-time banger' });
    upsertTrack(db, { ...fakeTrack, description: '' }); // a rescan writes the analysis again

    const track = getTrack(db, 'test-1');
    expect(track?.description).toBe('peak-time banger');
    expect(track?.source).toBe('user');
  });
});
