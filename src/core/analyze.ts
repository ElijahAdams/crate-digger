import { Essentia, EssentiaWASM } from 'essentia.js';

export function analysis(sample: Float32Array) {
  let essentia = new Essentia(EssentiaWASM);
  const vector = essentia.arrayToVector(sample);
  let songDetails = essentia.KeyExtractor(vector);
  return songDetails;
}
