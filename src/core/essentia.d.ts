// essentia.js ships typings in dist/core_api.d.ts but its entry point doesn't
// reference them, so we declare just the parts this project uses.
declare module 'essentia.js' {
  export const EssentiaWASM: unknown;
  export class Essentia {
    constructor(wasm: unknown);
    arrayToVector(samples: Float32Array): { delete(): void };
    KeyExtractor(signal: unknown): { key: string; scale: 'major' | 'minor'; strength: number };
    RhythmExtractor2013(signal: unknown): { bpm: number; confidence: number };
  }
}
