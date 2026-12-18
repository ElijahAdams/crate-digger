import { type ChangeEvent, type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { SuggestionResult, Track } from '../../core/types';
import { LibraryBar } from './components/LibraryBar';
import ProgressBar from './components/ProgressBar';
import SuggestionCards from './components/SuggestionCards';
import VibeInput from './components/VibeInput';
import Cover from './components/Cover';
import ApiKeySetting from './components/ApiKeySetting';
import KeyPill from './components/KeyPill';
import Fuse from 'fuse.js';
import styles from './App.module.css';

function App(): React.JSX.Element {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [searchText, setSearchText] = useState<string>('');
  const [current, setCurrent] = useState<Track | null>(null);
  const [played, setPlayed] = useState<Set<string>>(new Set());
  const [suggestions, setSuggestions] = useState<SuggestionResult>();
  const [vibe, setVibe] = useState<string>('');
  const [currentTrackDescription, setCurrentTrackDescription] = useState<string>('');
  const latestPick = useRef('');
  const [activeIndex, setActiveIndex] = useState(0); // highlighted search result
  const [menuOpen, setMenuOpen] = useState(false); // header actions in small windows
  const [notesOpen, setNotesOpen] = useState(false); // notes editor in small windows
  const searchInput = useRef<HTMLInputElement>(null);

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

  // Press "/" anywhere (outside a text field) to jump to the search box.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (
        e.key === '/' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        searchInput.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    setSearchText(input);
    setActiveIndex(0);
  };

  // Arrow keys move through results, Enter picks, Escape closes.
  const handleSearchKeys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, searchValues.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && searchValues[activeIndex]) {
      selectTrack(searchValues[activeIndex].item);
    } else if (e.key === 'Escape') {
      setSearchText('');
    }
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

  const descriptionChanged = current
    ? currentTrackDescription !== (current.description ?? '')
    : false;

  return (
    <div>
      <header className={styles.topbar}>
        <h1 className={styles.brand}>
          Crate <span>Digger</span>
        </h1>
        {/* Small windows fold these into a menu; wide windows show them inline */}
        <button
          className={`ghost ${styles.menuToggle}`}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
        <div className={`${styles.headerActions} ${menuOpen ? styles.open : ''}`}>
          <LibraryBar trackCount={tracks.length} onScanned={setTracks} />
          <ApiKeySetting />
        </div>
      </header>
      {progress && <ProgressBar done={progress.done} total={progress.total} />}

      <main className={styles.content}>
        <div className={styles.search}>
          <input
            ref={searchInput}
            className={styles.searchInput}
            value={searchText}
            onChange={handleSearch}
            onKeyDown={handleSearchKeys}
            placeholder={
              current
                ? 'Search the next track you play…  ( / )'
                : "Search for the track that's playing…  ( / )"
            }
            disabled={tracks.length === 0}
          />
          {searchValues.length > 0 && (
            <ul className={styles.results}>
              {searchValues.map(({ item }, i) => (
                <li key={item.id}>
                  <button
                    className={`${styles.result} ${i === activeIndex ? styles.active : ''}`}
                    onClick={() => selectTrack(item)}
                    onMouseEnter={() => setActiveIndex(i)}
                  >
                    <Cover trackId={item.id} size={36} />
                    <span className="track-text">
                      <span className="title">{item.title}</span>
                      <span className="artist">{item.artist || 'Unknown artist'}</span>
                    </span>
                    <span className="pill">{Math.round(item.bpm)}</span>
                    <KeyPill camelot={item.key} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {tracks.length === 0 ? (
          <div className={styles.emptyState}>
            <h2>Start with your music</h2>
            <p>Choose a folder above. Every track gets analyzed for BPM, key and energy, once.</p>
          </div>
        ) : !current ? (
          <div className={styles.emptyState}>
            <h2>What's playing?</h2>
            <p>Search for the track on your decks to get three picks for what comes next.</p>
          </div>
        ) : (
          <div className={styles.layout}>
            <section className={`panel ${styles.nowPlaying}`}>
              <span className="label">Now playing</span>
              <Cover key={current.id} trackId={current.id} size={160} className={styles.cover} />
              <div className="track-text">
                <span className={`title ${styles.title}`}>{current.title}</span>
                <span className="artist">{current.artist || 'Unknown artist'}</span>
              </div>
              <div className="pills">
                <span className="pill">{Math.round(current.bpm)} BPM</span>
                <KeyPill camelot={current.key} />
                <span className="pill">
                  {Math.floor(current.durationSec / 60)}:
                  {String(Math.round(current.durationSec % 60)).padStart(2, '0')}
                </span>
              </div>
              {/* Small windows hide the notes behind this toggle */}
              <button
                className={`ghost small ${styles.notesToggle}`}
                onClick={() => setNotesOpen((o) => !o)}
              >
                {notesOpen ? 'Hide notes' : '✎ Notes'}
              </button>
              <div className={`${styles.notes} ${notesOpen ? styles.open : ''}`}>
                <textarea
                  className={styles.description}
                  placeholder="Your notes on this track (the AI reads these)…"
                  value={currentTrackDescription}
                  onChange={(e) => setCurrentTrackDescription(e.target.value)}
                  rows={3}
                />
                {descriptionChanged && (
                  <button className="primary small" onClick={saveDescription}>
                    Save notes
                  </button>
                )}
              </div>
              <span className={`muted small ${styles.playedCount}`}>
                {played.size} played this session
              </span>
            </section>

            <div className={styles.next}>
              <VibeInput vibe={vibe} onChange={setVibe} onApply={applyVibe} />
              <SuggestionCards result={suggestions} onPlay={selectTrack} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
