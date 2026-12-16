/**
 * A key on the Camelot wheel, the DJ notation for harmonic mixing.
 * The number (1-12) is the position on the wheel; A = minor, B = major.
 * Keys mix well with the same key, ±1 on the wheel, or the same number with the other letter.
 */
export type Camelot = `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12}${'A' | 'B'}`;

/** One song in the DJ's library, as stored in the tracks table. */
export type Track = {
  /** SHA-1 hash of the file path, so the same file always gets the same id. */
  id: string;
  /** Full path to the audio file on disk. */
  path: string;
  /** Artist from the file's tags; empty string when the tag is missing. */
  artist: string;
  /** Title from the file's tags, or the file name when the tag is missing. */
  title: string;
  /** Genre from tags or the user. Not filled in by the scan yet. */
  genre?: string;
  /** Musical key in Camelot notation, from analysis. Missing if the key couldn't be mapped. */
  key?: Camelot;
  /** Length of the track in seconds. */
  durationSec: number;
  /** The DJ's own note about the track (mood, crowd, when to play it). Written by the user only, never the model. */
  description?: string;
  /** Where the values came from. 'user' rows were edited by hand and are never overwritten by a rescan. */
  source: 'analysis' | 'user';
  /** Tempo in beats per minute, rounded. */
  bpm: number;
  /** How clearly the audio matches its detected key, 0 to 1. Low values mean the key may be wrong. */
  keyStrength: number;
  /** How sure the beat tracker is about the BPM, about 0 to 5.3. Above ~3.5 is reliable, under ~1 is shaky. */
  bpmConfidence: number;
  /**
   * Average loudness/fullness of the track (RMS of the whole signal). Raw value: only
   * meaningful compared to other tracks in the same library. Higher = louder, punchier.
   */
  energy?: number;
  /**
   * How steady and groove-driven the rhythm is (Essentia danceability, roughly 0 to 3).
   * Higher = a steady, easy-to-dance-to beat; lower = loose, broken or ambient rhythm.
   */
  danceability?: number;
  /**
   * Where the sound's weight sits, as a spectral centroid in Hz. Raw value: compare within
   * the library. Higher = brighter (hi-hats, synths, air); lower = darker (bass-heavy, warm, muffled).
   */
  brightness?: number;
};

/** Everything Essentia measures for one track; scanFolder copies these onto a Track. */
export type AnalysisResults = {
  /** Root note as Essentia names it, e.g. 'Ab'. */
  key: string;
  /** 'major' or 'minor'. */
  scale: string;
  /** How clearly the audio matches the key, 0 to 1. */
  keyStrength: number;
  /** The key converted to Camelot; missing if the name couldn't be mapped. */
  camelotKey?: Camelot;
  /** Tempo in beats per minute, rounded. */
  bpm: number;
  /** Beat tracker confidence, about 0 to 5.3; above ~3.5 is reliable. */
  bpmConfidence: number;
  /** RMS of the whole track: average loudness/fullness (raw; compare within the library). */
  energy: number;
  /** Essentia danceability, roughly 0 to 3; higher = steadier groove. */
  danceability: number;
  /** Spectral centroid in Hz; higher sounds brighter, lower sounds darker. */
  brightness: number;
};

/** A validated suggestion: a real library track and the reason it was picked. */
export type TrackPick = { track: Track; reason: string };

/** The final picks, and whether the model or the score-only fallback chose them. */
export type SuggestionResult = { picks: TrackPick[]; source: 'model' | 'score' };
