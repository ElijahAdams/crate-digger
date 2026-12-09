import { Essentia, EssentiaWASM } from 'essentia.js';
import { AnalysisResults } from './types';
import { toCamelot } from './camelot';

const essentia = new Essentia(EssentiaWASM);

export function songAnalysis(sample: Float32Array): AnalysisResults {
  const vector = essentia.arrayToVector(sample);
  try {
    let { key, scale, strength } = essentia.KeyExtractor(vector);
    let camelotKey = toCamelot(`${key}-${scale}`);
    let { bpm, confidence } = essentia.RhythmExtractor2013(vector);
    return {
      key,
      scale,
      keyStrength: strength,
      camelotKey,
      bpm: Math.round(bpm),
      bpmConfidence: confidence
    };
  } catch (e) {
    throw new Error('Essentia analysis failed', { cause: e });
  } finally {
    vector.delete();
  }
}
