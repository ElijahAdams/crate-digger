import { scanFolder } from '../core/scan';
import { openDb } from '../core/store';

const path = process.argv[2];
if (!path) {
  console.error('Usage: npx tsx src/cli/try-scan.ts <path>');
  process.exit(1);
}
const db = openDb('./crate.db');
scanFolder(db, path).catch((e) => {
  console.error(e);
  process.exit(1);
});
