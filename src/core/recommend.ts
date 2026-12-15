import { getCompatibleKeys } from './camelot';
import { TRACK_SUGGESTION_AMOUNT, type Suggestion } from './prompt';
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

/** A track's feature scores as 0-100 ranks within the library (higher = more of it). */
export type FeaturePercentiles = { energy?: number; dance?: number; bright?: number };

/**
 * Ranks every track by one feature and returns each track's percentile (0-100).
 * Tracks missing the value are left out, so they get no score instead of a fake 0.
 * @param tracks - The whole library.
 * @param getValue - Picks the feature to rank by, e.g. (t) => t.energy.
 * @returns Map of track id to percentile.
 */
function rankBy(tracks: Track[], getValue: (t: Track) => number | undefined): Map<string, number> {
  const withValue = tracks.filter((t) => getValue(t) != null);
  // copy first: .sort() reorders the array it is called on
  const sorted = [...withValue].sort((a, b) => getValue(a)! - getValue(b)!);
  const ranks = new Map<string, number>();
  sorted.forEach((t, i) => ranks.set(t.id, Math.round(((i + 1) / sorted.length) * 100)));
  return ranks;
}

/**
 * Turns raw energy, danceability and brightness into 0-100 ranks within the library,
 * so the model can compare them ("bright 85" = brighter than 85% of the library).
 * Call once per request with getAllTracks, then look tracks up by id.
 * @param tracks - The whole library.
 * @returns Map of track id to its percentiles.
 */
export function toPercentiles(tracks: Track[]): Map<string, FeaturePercentiles> {
  const energy = rankBy(tracks, (t) => t.energy);
  const dance = rankBy(tracks, (t) => t.danceability);
  const bright = rankBy(tracks, (t) => t.brightness);

  const result = new Map<string, FeaturePercentiles>();
  for (const t of tracks) {
    result.set(t.id, {
      energy: energy.get(t.id),
      dance: dance.get(t.id),
      bright: bright.get(t.id)
    });
  }
  return result;
}

/**
 * Narrows the library to tracks that can be mixed after the current one:
 * BPM within ±BPM_TOLERANCE, key compatible on the Camelot wheel, and not the current track.
 * Tracks with no key are skipped.
 * @param tracks - Every track in the library (from getAllTracks).
 * @param current - The track playing now.
 * @returns The tracks that pass every rule, in their original order.
 */
export function filterCandidates(
  tracks: Track[],
  current: Track,
  playedTracks: Set<string> = new Set()
): Track[] {
  if (!current.key) return [];
  const compatibleKeys = getCompatibleKeys(current.key);
  return tracks.filter((t) => {
    if (playedTracks.has(t.id)) return false;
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

/** A validated suggestion: a real library track and the model's reason for it. */
export type TrackPick = { track: Track; reason: string };

/**
 * Checks the model's answer and maps its row numbers back to tracks.
 * Valid means exactly TRACK_SUGGESTION_AMOUNT picks, no repeats, and every number
 * between 1 and candidates.length.
 * @param suggestion - The parsed model output.
 * @param candidates - The ranked candidates that were sent in the prompt, in the same order.
 * @returns The picks as tracks with reasons, or null if the answer is invalid.
 */
export function validatePicks(suggestion: Suggestion, candidates: Track[]): TrackPick[] | null {
  const suggestionSet = new Set(suggestion.picks.map((p) => p.pick));

  const validLength =
    suggestion.picks.length === TRACK_SUGGESTION_AMOUNT &&
    suggestionSet.size === TRACK_SUGGESTION_AMOUNT;
  // Ensure every suggestion is within the candidates range.
  const validIds = suggestion.picks.every((p) => {
    return p.pick > 0 && p.pick <= candidates.length;
  });
  if (validLength && validIds) {
    return suggestion.picks.map((p) => {
      return { track: candidates[p.pick - 1], reason: p.reason };
    });
  }
  return null;
}

/**
 * Explains a candidate in plain words, for picks made without the model.
 * Example: "score only: same key, +2 BPM" or "score only: relative key, -1 BPM (double time)".
 * @param candidate - A track that already passed filterCandidates.
 * @param current - The track playing now.
 * @returns A short reason string.
 */
export function describeMatch(candidate: Track, current: Track): string {
  let keyText = 'relative key';
  if (candidate.key === current.key) keyText = 'same key';
  else if (candidate.key?.at(-1) === current.key?.at(-1)) keyText = 'next key on the wheel';

  // compare against whichever of same / double / half time is closest
  const targets = [
    { bpm: current.bpm, label: '' },
    { bpm: current.bpm * 2, label: ' (double time)' },
    { bpm: current.bpm / 2, label: ' (half time)' }
  ];
  const nearest = targets.reduce((best, t) =>
    Math.abs(candidate.bpm - t.bpm) < Math.abs(candidate.bpm - best.bpm) ? t : best
  );
  const diff = Math.round(candidate.bpm - nearest.bpm);
  const bpmText = diff === 0 ? 'same BPM' : `${diff > 0 ? '+' : ''}${diff} BPM`;

  return `score only: ${keyText}, ${bpmText}${nearest.label}`;
}

/**
 * The offline / failure fallback: the top ranked candidates with score-based reasons.
 * @param ranked - Output of rankCandidates (best first).
 * @param current - The track playing now.
 * @returns picks to the limit of TRACK_SUGGESTION_AMOUNT.
 */
export function fallbackPicks(ranked: ScoredTrack[], current: Track): TrackPick[] {
  return ranked
    .slice(0, TRACK_SUGGESTION_AMOUNT)
    .map((r) => ({ track: r.track, reason: describeMatch(r.track, current) }));
}
