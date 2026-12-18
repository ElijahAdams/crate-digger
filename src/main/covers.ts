/**
 * Cover art for the UI, served through a custom "cover" URL scheme.
 *
 * The art lives inside each MP3 (an ID3 picture tag). Reading it means parsing the file,
 * so the first request copies it into userData/covers/{id} and later requests read that file.
 * Covers are not stored in SQLite: they are large and would slow down every track query.
 *
 * The page asks for an image at cover://{trackId}, and main answers like a tiny local server.
 * A custom scheme is needed because the page is not allowed to read file:// paths directly.
 */
import { app, protocol } from 'electron';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { parseFile } from 'music-metadata';
import { getTrack } from '../core/store';
import type { Track } from '../core/types';

/**
 * Marks "cover" as a standard, secure scheme so <img> can load it like https.
 * Must run before the app is ready.
 */
export function registerCoverScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: 'cover', privileges: { standard: true, secure: true } }
  ]);
}

/**
 * Returns a track's cover image bytes, reading the cache first and the MP3 second.
 * @param track - The track whose art to load.
 * @returns The image bytes, or null if the file has no embedded picture.
 */
export async function getCover(track: Track): Promise<Uint8Array | null> {
  const folder = join(app.getPath('userData'), 'covers');
  const cached = join(folder, track.id);
  if (existsSync(cached)) return readFileSync(cached);

  const { common } = await parseFile(track.path);
  const picture = common.picture?.[0];
  if (!picture) return null;

  mkdirSync(folder, { recursive: true });
  writeFileSync(cached, picture.data);
  return picture.data;
}

/**
 * Answers cover://{trackId} requests with the track's art, or a 404 when there is none.
 * Call after the app is ready.
 * @param db - The open library database, used to find the track's file path.
 */
export function handleCoverRequests(db: DatabaseSync): void {
  protocol.handle('cover', async (request) => {
    const id = new URL(request.url).hostname;
    const track = getTrack(db, id);
    const image = track ? await getCover(track).catch(() => null) : null;
    if (!image) return new Response(null, { status: 404 });
    // The browser detects JPEG vs PNG from the bytes, so no content type is needed.
    // new Uint8Array(...) copies into a plain ArrayBuffer, which is what Response's types expect.
    return new Response(new Uint8Array(image));
  });
}
