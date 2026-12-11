import { songAnalysis } from '../core/analyze';
import { getCompatibleKeys } from '../core/camelot';
import { decode } from '../core/decode';

const path = process.argv[2];
if (!path) {
  console.error('Usage: npx tsx src/cli/try-analyze.ts <file.mp3>');
  process.exit(1);
}

const sample = decode(path);
console.log(`Decoded ${(sample.length / 44100).toFixed(1)}s of audio`);
let songdetails = songAnalysis(sample);

console.log(songdetails);
const compatibleKey = songdetails.camelotKey ? getCompatibleKeys(songdetails.camelotKey) : [];
console.log('compatible keys ' + compatibleKey);
