import { Essentia, EssentiaWASM } from 'essentia.js';
import { AnalysisResults } from './types';
import { toCamelot } from './camelot';
import { execFileSync } from 'node:child_process';

const essentia = new Essentia(EssentiaWASM);

export function songAnalysis(sample: Float32Array): AnalysisResults {
  const vector = essentia.arrayToVector(sample);
  try {
    let { key, scale, strength } = essentia.KeyExtractor(vector);
    let camelotKey = toCamelot(`${key}-${scale}`);
    let { bpm, confidence } = essentia.RhythmExtractor2013(vector);
    // The defaults fit our audio (44.1 kHz mono from decode), so only the signal is passed.
    const { rms } = essentia.RMS(vector);
    const { danceability } = essentia.Danceability(vector);
    const { centroid } = essentia.SpectralCentroidTime(vector);
    return {
      key,
      scale,
      keyStrength: strength,
      camelotKey,
      bpm: Math.round(bpm),
      bpmConfidence: confidence,
      energy: rms,
      danceability,
      brightness: centroid
    };
  } catch (e) {
    throw new Error('Essentia analysis failed', { cause: e });
  } finally {
    vector.delete();
  }
}

/**
 * Decodes an audio file into raw samples using ffmpeg.
 * @param path - Path to the song file
 * @returns  mono samples at 44.1 kHz.
 */
export function decode(path: string): Float32Array {
  const buf = execFileSync(
    'ffmpeg',
    ['-i', path, '-f', 'f32le', '-ac', '1', '-ar', '44100', '-v', 'error', 'pipe:1'],
    { maxBuffer: 1024 * 1024 * 500 }
  );
  // copy so the Float32Array starts on a 4-byte boundary
  return new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}
