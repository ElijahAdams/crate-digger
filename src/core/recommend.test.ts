import { describe, expect, test } from 'vitest';
import {
  bpmDistance,
  describeMatch,
  fallbackPicks,
  filterCandidates,
  rankCandidates,
  scoreTrack,
  validatePicks
} from './recommend';
import type { Camelot, Track } from './types';

/** Builds a test track; only id, bpm and key matter for these tests. */
function track(id: string, bpm: number, key?: Camelot): Track {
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

describe('bpmDistance', () => {
  test.each([
    { bpm: 124, target: 124, expected: 0, why: 'same BPM' },
    { bpm: 131.44, target: 124, expected: 0.06, why: 'exactly 6% faster' },
    { bpm: 142, target: 70, expected: 2 / 140, why: 'double time, 2 BPM off' },
    { bpm: 140, target: 70, expected: 0, why: 'exact double time' },
    { bpm: 35, target: 70, expected: 0, why: 'exact half time' },
    { bpm: 105, target: 70, expected: 0.25, why: 'between same and double' }
  ])('$bpm vs $target = $expected ($why)', ({ bpm, target, expected }) => {
    expect(bpmDistance(bpm, target)).toBeCloseTo(expected, 5);
  });
});

describe('filterCandidates', () => {
  const current = track('current', 124, '8A');

  test.each([
    { candidate: track('same', 124, '8A'), kept: true, why: 'same key and BPM' },
    { candidate: track('left', 124, '7A'), kept: true, why: 'one step left on the wheel' },
    { candidate: track('right', 124, '9A'), kept: true, why: 'one step right on the wheel' },
    { candidate: track('swap', 124, '8B'), kept: true, why: 'swapped letter' },
    { candidate: track('far', 124, '10A'), kept: false, why: 'two steps away' },
    { candidate: track('other', 124, '3B'), kept: false, why: 'unrelated key' },
    { candidate: track('nokey', 124), kept: false, why: 'no key' },
    { candidate: track('fast-ok', 131, '8A'), kept: true, why: '5.6% faster' },
    { candidate: track('fast-no', 132, '8A'), kept: false, why: '6.5% faster' },
    { candidate: track('slow-ok', 117, '8A'), kept: true, why: '5.6% slower' },
    { candidate: track('slow-no', 116, '8A'), kept: false, why: '6.5% slower' }
  ])('$candidate.id kept=$kept ($why)', ({ candidate, kept }) => {
    expect(filterCandidates([candidate], current)).toEqual(kept ? [candidate] : []);
  });

  test.each([
    { candidate: track('double-near', 142, '8A'), kept: true, why: '142 is near 140' },
    { candidate: track('double-under', 139, '8A'), kept: true, why: '139 is near 140' },
    { candidate: track('half', 35, '8A'), kept: true, why: 'half time' },
    { candidate: track('triple', 210, '8A'), kept: false, why: 'triple time' },
    { candidate: track('between', 105, '8A'), kept: false, why: 'neither same nor double' }
  ])('at 70 BPM, $candidate.id kept=$kept ($why)', ({ candidate, kept }) => {
    expect(filterCandidates([candidate], track('current', 70, '8A'))).toEqual(
      kept ? [candidate] : []
    );
  });

  test('never returns the current track', () => {
    expect(filterCandidates([current], current)).toEqual([]);
  });

  test('returns nothing when the current track has no key', () => {
    expect(filterCandidates([track('same', 124, '8A')], track('current', 124))).toEqual([]);
  });

  test('skips tracks that were already played', () => {
    const played = track('played', 124, '8A');
    const fresh = track('fresh', 124, '8A');
    expect(filterCandidates([played, fresh], current, new Set(['played']))).toEqual([fresh]);
  });

  test('keeps every match when nothing was played', () => {
    const a = track('a', 124, '8A');
    const b = track('b', 124, '8A');
    expect(filterCandidates([a, b], current, new Set())).toEqual([a, b]);
  });
});

describe('scoreTrack', () => {
  const current = track('current', 124, '8A');

  test.each([
    { candidate: track('same', 124, '8A'), expected: 3, why: 'same key' },
    { candidate: track('right', 124, '9A'), expected: 2, why: 'one step on the wheel' },
    { candidate: track('swap', 124, '8B'), expected: 1, why: 'swapped letter' },
    {
      candidate: track('faster', 130, '8A'),
      expected: 3 - (130 / 124 - 1) * 10,
      why: 'BPM penalty'
    }
  ])('$candidate.id scores $expected ($why)', ({ candidate, expected }) => {
    expect(scoreTrack(candidate, current)).toBeCloseTo(expected, 5);
  });

  test('double time gets no BPM penalty', () => {
    expect(scoreTrack(track('double', 140, '8A'), track('current', 70, '8A'))).toBeCloseTo(3, 5);
  });
});

describe('rankCandidates', () => {
  const current = track('current', 124, '8A');

  test('sorts best first', () => {
    const ranked = rankCandidates(
      [track('swap', 124, '8B'), track('same', 124, '8A'), track('right', 124, '9A')],
      current
    );
    expect(ranked.map((r) => r.track.id)).toEqual(['same', 'right', 'swap']);
  });

  test('key match outweighs a small BPM gap', () => {
    const ranked = rankCandidates(
      [track('right', 124, '9A'), track('same-fast', 131, '8A')],
      current
    );
    expect(ranked.at(0)?.track.id).toBe('same-fast');
  });

  test('keeps only the top `limit`', () => {
    const many = Array.from({ length: 30 }, (_, i) => track(`t${i}`, 124, '8A'));
    expect(rankCandidates(many, current)).toHaveLength(25);
    expect(rankCandidates(many, current, 3)).toHaveLength(3);
  });

  test('returns an empty list for no candidates', () => {
    expect(rankCandidates([], current)).toEqual([]);
  });
});

describe('validatePicks', () => {
  const candidates = Array.from({ length: 5 }, (_, i) => track(`c${i + 1}`, 124, '8A'));
  const picks = (...nums: number[]) => ({ picks: nums.map((n) => ({ pick: n, reason: `r${n}` })) });

  test('maps row numbers back to tracks, in order', () => {
    expect(validatePicks(picks(2, 5, 1), candidates)).toEqual([
      { track: candidates[1], reason: 'r2' },
      { track: candidates[4], reason: 'r5' },
      { track: candidates[0], reason: 'r1' }
    ]);
  });

  test.each([
    { nums: [1, 2], why: 'only 2 picks' },
    { nums: [1, 2, 3, 4], why: '4 picks' },
    { nums: [1, 1, 2], why: 'a repeated pick' },
    { nums: [0, 1, 2], why: 'row 0 does not exist' },
    { nums: [1, 2, 6], why: 'row 6 is past the end' }
  ])('rejects $nums ($why)', ({ nums }) => {
    expect(validatePicks(picks(...nums), candidates)).toBeNull();
  });
});

describe('describeMatch', () => {
  const current = track('current', 124, '8A');

  test.each([
    { candidate: track('a', 124, '8A'), expected: 'score only: same key, same BPM' },
    { candidate: track('b', 126, '9A'), expected: 'score only: next key on the wheel, +2 BPM' },
    { candidate: track('c', 121, '8B'), expected: 'score only: relative key, -3 BPM' },
    { candidate: track('d', 250, '8A'), expected: 'score only: same key, +2 BPM (double time)' },
    { candidate: track('e', 62, '8A'), expected: 'score only: same key, same BPM (half time)' }
  ])('$candidate.id: $expected', ({ candidate, expected }) => {
    expect(describeMatch(candidate, current)).toBe(expected);
  });
});

describe('fallbackPicks', () => {
  const current = track('current', 124, '8A');

  test('takes the top 3 ranked, with score-only reasons', () => {
    const ranked = rankCandidates(
      [
        track('swap', 124, '8B'),
        track('same', 124, '8A'),
        track('right', 124, '9A'),
        track('x', 125, '8B')
      ],
      current
    );
    const result = fallbackPicks(ranked, current);
    expect(result.map((p) => p.track.id)).toEqual(['same', 'right', 'swap']);
    expect(result.every((p) => p.reason.startsWith('score only:'))).toBe(true);
  });

  test('returns fewer than 3 when there are fewer candidates', () => {
    expect(
      fallbackPicks(rankCandidates([track('same', 124, '8A')], current), current)
    ).toHaveLength(1);
  });
});
