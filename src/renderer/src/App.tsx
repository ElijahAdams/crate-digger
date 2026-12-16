import { useEffect, useState } from 'react';
import type { Track } from '../../core/types';
import { LibraryBar } from './components/LibraryBar';
import ProgressBar from './components/ProgressBar';

function App(): React.JSX.Element {
  const [tracks, setTracks] = useState<Track[]>([]);

  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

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

  return (
    <main className="app">
      {progress && <ProgressBar done={progress.done} total={progress.total} />}
      <LibraryBar trackCount={tracks.length} onScanned={setTracks} />
    </main>
  );
}

export default App;
