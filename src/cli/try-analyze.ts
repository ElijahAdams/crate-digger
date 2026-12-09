import { execFileSync } from 'node:child_process';
import { songAnalysis } from '../core/analyze';
import { getCompatibleKeys } from '../core/camelot';

const path = process.argv[2];
if (!path) {
  console.error('Usage: npx tsx src/cli/try-analyze.ts <file.mp3>');
  process.exit(1);
}

/**
 * Decodes an audio file into raw samples using ffmpeg.
 * @param path - Path to the song file
 * @returns { Float32Array } of mono samples at 44.1 kHz.
 */
function decode(path: string): Float32Array {
  const buf = execFileSync(
    'ffmpeg',
    ['-i', path, '-f', 'f32le', '-ac', '1', '-ar', '44100', '-v', 'error', 'pipe:1'],
    { maxBuffer: 1024 * 1024 * 500 }
  );
  // copy so the Float32Array starts on a 4-byte boundary
  return new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

const sample = decode(path);
console.log(`Decoded ${(sample.length / 44100).toFixed(1)}s of audio`);
let songdetails = songAnalysis(sample);

console.log(songdetails);
const compatibleKey = songdetails.camelotKey ? getCompatibleKeys(songdetails.camelotKey) : [];
console.log('compatible keys ' + compatibleKey);
