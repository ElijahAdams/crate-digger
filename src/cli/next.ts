import { parseArgs, styleText } from 'node:util';
import { findTrackByTitle, getAllTracks, openDb } from '../core/store';
import { getSuggestions } from '../core/suggest';
import { filterCandidates, rankCandidates } from '../core/recommend';

/**
 * Reads the command line: npx tsx src/cli/next.ts "Title" --vibe "darker"
 * Hint: parseArgs({ allowPositionals: true, options: { vibe: { type: 'string' } } })
 * @returns The title search text and the optional vibe.
 */
function readArgs(): { query: string; vibe?: string } {
  // 1. parse args; if no title was given, print usage and process.exit(1)
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { vibe: { type: 'string' } }
  });
  const songTitle = positionals[0];
  if (!songTitle) {
    console.error('Usage: npx tsx src/cli/next.ts "<songtitle>" [--vibe "<vibe>"]');
    process.exit(1);
  }
  return { query: songTitle, vibe: values.vibe };
}

/**
 * Suggests the next tracks for the given title and prints them.
 */
async function main(): Promise<void> {
  const { query, vibe } = readArgs();
  const start = performance.now();
  const db = openDb('./crate.db');
  const tracks = findTrackByTitle(db, query);
  if (tracks.length < 1) {
    console.log(`song not found: ${query}`);
    process.exit(1);
  }
  if (tracks.length > 1)
    console.log(`multiple songs found using first found ${tracks[0].artist} - ${tracks[0].title}`);
  const current = tracks[0];
  //TODO: ask for a more exact title or ask to select which artist.
  const libraryTracks = getAllTracks(db);

  const filteredCandidates = filterCandidates(libraryTracks, current);
  console.log('filtered Tracks: ' + filteredCandidates.map((f) => f.title).join(',') + '\n');

  const ranked = rankCandidates(filteredCandidates, current);
  console.log('Ranked Tracks: ' + ranked.map((r) => r.track.title).join(',') + '\n');

  const suggestions = await getSuggestions(current, ranked, vibe);

  console.log(
    styleText(
      'green',
      `Now Playing: ${current.artist} - ${current.title} (${current.bpm}, ${current.key})`
    )
  );
  if (suggestions.picks.length < 1) {
    console.log(styleText('red', 'No compatible tracks in your library'));
  } else {
    console.log(styleText('underline', 'Suggestions'));
  }
  suggestions.picks.forEach((p, i) => {
    const track = p.track;
    const count = i + 1;
    console.log(
      styleText(
        'yellow',
        `${count}: ${track.artist} - ${track.title} (${track.bpm}, ${track.key}) Picked for: ${p.reason} \n`
      )
    );
  });
  console.log(styleText('cyan', `Source: ${suggestions.source}`));
  const end = performance.now();
  const duration = end - start;
  console.log(styleText('dim', `Took ${duration.toFixed(2)} ms`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
