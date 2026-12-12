import { getCompatibleKeys } from './camelot';
import type { Track } from './types';

/** How far a candidate's BPM can be from the current track's, as a fraction (0.06 = ±6%). */
export const BPM_TOLERANCE = 0.06;

/**
 * How far a BPM is from a target, as a fraction, counting double and half time as matches.
 * Example: 142 vs 70 compares against 140 and returns about 0.014 (1.4%).
 * @param bpm - The candidate track's BPM.
 * @param target - The current track's BPM.
 * @returns The smallest fractional distance to target, target * 2 or target / 2.
 */
export function bpmDistance(bpm: number, target: number): number {
  return Math.min(...[target, target * 2, target / 2].map((t) => Math.abs(bpm / t - 1)));
}

/**
 * Checks whether a BPM is within ±BPM_TOLERANCE of a target BPM.
 * @param bpm - The candidate track's BPM.
 * @param target - The BPM to compare against (current BPM, or its double or half).
 * @returns true if bpm is within the tolerance of target.
 */
function isNear(bpm: number, target: number): boolean {
  const trackBpmPercentage = bpm / target;
  const withinBmpTolerance =
    1 - BPM_TOLERANCE <= trackBpmPercentage && trackBpmPercentage <= 1 + BPM_TOLERANCE;
  return withinBmpTolerance;
}

/**
 * Narrows the library to tracks that can be mixed after the current one:
 * BPM within ±BPM_TOLERANCE, key compatible on the Camelot wheel, and not the current track.
 * Tracks with no key are skipped.
 * @param tracks - Every track in the library (from getAllTracks).
 * @param current - The track playing now.
 * @returns The tracks that pass every rule, in their original order.
 */
export function filterCandidates(tracks: Track[], current: Track): Track[] {
  if (!current.key) return [];
  const compatibleKeys = getCompatibleKeys(current.key);
  return tracks.filter((t) => {
    if (t.id === current.id) return false;
    if (!t.key || !compatibleKeys.includes(t.key)) return false;
    return (
      isNear(t.bpm, current.bpm) || isNear(t.bpm, current.bpm * 2) || isNear(t.bpm, current.bpm / 2)
    );
  });
}

/** How many top-scored candidates get sent to the model. */
export const MAX_CANDIDATES = 25;

/** A candidate track paired with its score; higher is a better next track. */
export type ScoredTrack = { track: Track; score: number };

/**
 * Scores how well a candidate mixes after the current track.
 * Key: same key = 3, ±1 on the wheel = 2, swapped letter = 1.
 * BPM: subtract a penalty that grows with the BPM distance.
 * @param candidate - A track that already passed filterCandidates.
 * @param current - The track playing now.
 * @returns The score; higher is better.
 */
export function scoreTrack(candidate: Track, current: Track): number {
  let score = 0;
  const bpmPenaltyMultiplier = 10;
  if (current.key === candidate.key) score += 3;
  else if (current.key?.at(-1) !== candidate.key?.at(-1)) score += 1;
  else {
    // Assume the passed in candidate has already been filtered on camelotKey
    // so the only other possibility is that is wthin the compatible keys.
    score += 2;
  }
  const bpmPercentageDiffValue = bpmDistance(candidate.bpm, current.bpm) * bpmPenaltyMultiplier;
  score -= bpmPercentageDiffValue;
  return score;
}

/**
 * Scores every candidate, sorts best first, and keeps the top `limit`.
 * @param candidates - Tracks from filterCandidates.
 * @param current - The track playing now.
 * @param limit - How many to keep (default MAX_CANDIDATES).
 * @returns The top candidates with their scores, best first.
 */
export function rankCandidates(
  candidates: Track[],
  current: Track,
  limit: number = MAX_CANDIDATES
): ScoredTrack[] {
  const scoredCandidates = candidates.map((c) => {
    return { track: c, score: scoreTrack(c, current) };
  });
  return scoredCandidates
    .sort((a, b) => {
      return b.score - a.score;
    })
    .slice(0, limit);
}
