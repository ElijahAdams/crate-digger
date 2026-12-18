import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { SuggestionResult, Track } from '../../core/types';
import { LibraryBar } from './components/LibraryBar';
import ProgressBar from './components/ProgressBar';
import SuggestionCards from './components/SuggestionCards';
import VibeInput from './components/VibeInput';
import Cover from './components/Cover';
import ApiKeySetting from './components/ApiKeySetting';
import Fuse from 'fuse.js';

function App(): React.JSX.Element {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [searchText, setSearchText] = useState<string>('');
  const [current, setCurrent] = useState<Track | null>(null);
  const [played, setPlayed] = useState<Set<string>>(new Set());
  const [suggestions, setSuggestions] = useState<SuggestionResult>();
  const [vibe, setVibe] = useState<string>('');
  const [currentTrackDescription, setCurrentTrackDescription] = useState<string>('');
  const latestPick = useRef('');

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
  const selectTrack = async (track: Track) => {
    const updatedPlayed = current ? new Set(played).add(current.id) : played;
    setPlayed(updatedPlayed);
    setCurrent(track);
    setSearchText('');
    setCurrentTrackDescription(track.description ?? '');

    await fetchSuggestions(track.id, updatedPlayed, vibe);
  };

  // Shared by picking a track and by changing the vibe.
  // Takes values as arguments so it never reads stale state from an older render.
  const fetchSuggestions = async (trackId: string, playedIds: Set<string>, vibeText: string) => {
    latestPick.current = trackId;
    setSuggestions(undefined); // clear old cards while the model thinks
    const llmSuggestions: SuggestionResult = await window.crate.getSuggestions(
      trackId,
      [...playedIds],
      vibeText.trim() || undefined
    );
    if (latestPick.current === trackId) setSuggestions(llmSuggestions);
  };

  const applyVibe = (vibeText: string) => {
    if (current) fetchSuggestions(current.id, played, vibeText);
  };

  const saveDescription = async () => {
    if (!current) return;
    const updatedTrack = await window.crate.updateTrack(current.id, currentTrackDescription);
    setTracks((prev) => prev.map((item) => (item.id === updatedTrack.id ? updatedTrack : item)));
    setCurrent(updatedTrack);
  };

  return (
    <main className="app">
      {progress && <ProgressBar done={progress.done} total={progress.total} />}
      <LibraryBar trackCount={tracks.length} onScanned={setTracks} />
      <ApiKeySetting />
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
        <>
          <input
            placeholder="Add track Description"
            value={currentTrackDescription}
            onChange={(e) => setCurrentTrackDescription(e.target.value)}
          ></input>
          <button onClick={saveDescription}>Save Description </button>
          <p>
            <Cover key={current.id} trackId={current.id} size={48} /> Now playing:{' '}
            {current.artist || 'Unknown'} - {current.title} ({current.bpm} BPM, {current.key ?? '?'}
            )
          </p>
        </>
      )}
      {current && <VibeInput vibe={vibe} onChange={setVibe} onApply={applyVibe} />}
      {current && !suggestions && <p>Thinking…</p>}
      {suggestions && <SuggestionCards result={suggestions} onPlay={selectTrack} />}
    </main>
  );
}

export default App;
