import { type ChangeEvent, useEffect, useMemo, useState } from 'react';
import type { Track } from '../../core/types';
import { LibraryBar } from './components/LibraryBar';
import ProgressBar from './components/ProgressBar';
import Fuse from 'fuse.js';

function App(): React.JSX.Element {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [searchText, setSearchText] = useState<string>('');
  const [current, setCurrent] = useState<Track | null>(null);

  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const fuse = useMemo(
    () =>
      new Fuse(tracks, {
        keys: [
          { name: 'title', weight: 2 },
          { name: 'artist', weight: 1 },
          { name: 'description', weight: 0.5 }
        ],
        ignoreLocation: true,
        threshold: 0.4,
        includeScore: true
      }),
    [tracks]
  );
  const searchValues = searchText.trim() ? fuse.search(searchText, { limit: 10 }) : [];

  // Load the library once when the window opens. The empty [] means "run only on mount".
  useEffect(() => {
    window.crate.getTracks().then(setTracks);
  }, []);

  // Subscribe to scan progress for as long as the app is open.
  // Returning the unsubscribe function lets React remove the listener on unmount.
  useEffect(() => {
    return window.crate.onScanProgress((done, total) => {
      setProgress(done < total ? { done, total } : null); // hide when finished
    });
  }, []);

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    setSearchText(input);
  };

  // Clicking a result makes it the track playing now and closes the list.
  const selectTrack = (track: Track) => {
    setCurrent(track);
    setSearchText('');
  };

  return (
    <main className="app">
      {progress && <ProgressBar done={progress.done} total={progress.total} />}
      <LibraryBar trackCount={tracks.length} onScanned={setTracks} />
      <input value={searchText} onChange={handleSearch} placeholder="search tracks"></input>
      <ul>
        {searchValues.map(({ item }) => (
          <li key={item.id}>
            <button onClick={() => selectTrack(item)}>
              {item.artist || 'Unknown'} - {item.title}
            </button>
          </li>
        ))}
      </ul>
      {current && (
        <p>
          Now playing: {current.artist || 'Unknown'} - {current.title} ({current.bpm} BPM,{' '}
          {current.key ?? '?'})
        </p>
      )}
    </main>
  );
}

export default App;
