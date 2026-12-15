import { describe, expect, test, vi } from 'vitest';
import { rankCandidates } from './recommend';
import { getSuggestions } from './suggest';
import type { Camelot, Track } from './types';

function track(id: string, bpm: number, key: Camelot): Track {
  return {
    id,
    path: `/fake/${id}.mp3`,
    artist: 'Test Artist',
    title: id,
    durationSec: 180,
    bpm,
    bpmConfidence: 3,
    key,
    keyStrength: 0.8,
    source: 'analysis'
  };
}

const current = track('current', 124, '8A');
const ranked = rankCandidates(
  [
    track('same', 124, '8A'),
    track('right', 124, '9A'),
    track('swap', 124, '8B'),
    track('left', 124, '7A')
  ],
  current
);
const percentiles = new Map(); // features don't affect these tests
// ranked order: same, right, left, swap (rows 1-4 in the prompt)
const answer = (...nums: number[]) => ({
  picks: nums.map((n) => ({ pick: n, reason: `vibe ${n}` }))
});

describe('getSuggestions', () => {
  test('uses the model picks when they are valid', async () => {
    const fake = vi.fn().mockResolvedValue(answer(4, 1, 2));
    const result = await getSuggestions(current, ranked, percentiles, 'darker', fake);
    expect(result.source).toBe('model');
    expect(result.picks.map((p) => p.track.id)).toEqual(['swap', 'same', 'right']);
    expect(result.picks.at(0)?.reason).toBe('vibe 4');
    expect(fake).toHaveBeenCalledWith(
      current,
      ranked.map((r) => r.track),
      percentiles,
      'darker'
    );
  });

  test.each([
    { why: 'the model returns null', fake: () => Promise.resolve(null) },
    { why: 'the call throws', fake: () => Promise.reject(new Error('offline')) },
    { why: 'the answer is invalid', fake: () => Promise.resolve(answer(1, 2, 99)) }
  ])('falls back to score-only picks when $why', async ({ fake }) => {
    const result = await getSuggestions(current, ranked, percentiles, undefined, fake);
    expect(result.source).toBe('score');
    expect(result.picks.map((p) => p.track.id)).toEqual(['same', 'right', 'left']);
    expect(result.picks.every((p) => p.reason.startsWith('score only:'))).toBe(true);
  });

  test('skips the model when there are fewer candidates than the required amount', async () => {
    const fake = vi.fn();
    const result = await getSuggestions(current, ranked.slice(0, 2), percentiles, undefined, fake);
    expect(fake).not.toHaveBeenCalled();
    expect(result).toEqual({
      source: 'score',
      picks: [
        { track: ranked[0].track, reason: 'score only: same key, same BPM' },
        { track: ranked[1].track, reason: 'score only: next key on the wheel, same BPM' }
      ]
    });
  });
});
