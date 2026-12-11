import { getTrack, hasTrack, openDb, upsertTrack } from '../core/store';

const db = openDb('./crate.db');
upsertTrack(db, {
  id: 'test-1',
  path: '/fake/song.mp3',
  artist: 'Test Artist',
  title: 'Test Song',
  description: 'This a dope song',
  durationSec: 180,
  bpm: 124,
  bpmConfidence: 3.2,
  key: '8A',
  keyStrength: 0.8,
  source: 'analysis'
});
console.log('saved');

console.log(getTrack(db, 'test-1'));
console.log(hasTrack(db, 'test-2'));
