import { suggestNext } from './llm';
import { TRACK_SUGGESTION_AMOUNT } from './prompt';
import {
  fallbackPicks,
  type FeaturePercentiles,
  validatePicks,
  type ScoredTrack,
  type TrackPick
} from './recommend';
import type { Track } from './types';

/** The final  picks, and whether the model or the scorer chose them. */
export type SuggestionResult = { picks: TrackPick[]; source: 'model' | 'score' };

/**
 * Asks the model for a number of picks and falls back to the scorer's top picks when the call
 * fails, returns nothing, or returns an invalid answer. Also skips the model
 * when there are fewer than the targer amount of candidates, since it cannot pick from fewer.
 * @param current - The track playing now.
 * @param ranked - Output of rankCandidates (best first).
 * @param vibe - Optional steering text from the DJ.
 * @param suggest - The model call; tests pass a fake here.
 * @returns The picks and their source.
 */
export async function getSuggestions(
  current: Track,
  ranked: ScoredTrack[],
  percentiles: Map<string, FeaturePercentiles>,
  vibe?: string,
  suggest: typeof suggestNext = suggestNext
): Promise<SuggestionResult> {
  const candidates = ranked.map((r) => r.track);

  if (candidates.length >= TRACK_SUGGESTION_AMOUNT) {
    try {
      const suggestion = await suggest(current, candidates, percentiles, vibe);
      const picks = suggestion ? validatePicks(suggestion, candidates) : null;
      if (picks) return { picks, source: 'model' };
      console.warn('Model answer was missing or invalid; using score-only picks.');
    } catch (e) {
      console.warn(`Model call failed (${(e as Error).message}); using score-only picks.`);
    }
  }

  return { picks: fallbackPicks(ranked, current), source: 'score' };
}
