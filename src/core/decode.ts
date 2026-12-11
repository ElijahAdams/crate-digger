import { execFileSync } from 'child_process';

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
