import { Essentia, EssentiaWASM } from 'essentia.js';
import { SongDetails } from './types';

export function songAnalysis(sample: Float32Array): SongDetails {
  let essentia = new Essentia(EssentiaWASM);
  const vector = essentia.arrayToVector(sample);
  let songDetails: SongDetails = essentia.KeyExtractor(vector);
  return songDetails;
}
