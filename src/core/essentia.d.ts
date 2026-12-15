// essentia.js ships typings in dist/core_api.d.ts but its entry point doesn't
// reference them, so we declare just the parts this project uses.
declare module 'essentia.js' {
  export const EssentiaWASM: unknown;
  export class Essentia {
    constructor(wasm: unknown);
    arrayToVector(samples: Float32Array): { delete(): void };
    KeyExtractor(signal: unknown): { key: string; scale: 'major' | 'minor'; strength: number };
    RhythmExtractor2013(signal: unknown): { bpm: number; confidence: number };
    /** Root mean square of the signal (overall loudness / energy). */
    RMS(array: unknown): { rms: number };
    /** Danceability, roughly 0 to 3; higher is more danceable. Slow on long signals. */
    Danceability(
      signal: unknown,
      maxTau?: number,
      minTau?: number,
      sampleRate?: number
    ): {
      danceability: number;
    };
    /** Spectral centroid in Hz, computed in the time domain; higher sounds brighter. */
    SpectralCentroidTime(array: unknown, sampleRate?: number): { centroid: number };
  }
}
