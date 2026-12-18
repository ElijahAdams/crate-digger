import { useState } from 'react';
import type { Track } from '../../../core/types';
import styles from './LibraryBar.module.css';

type Props = {
  /** How many tracks are in the library now. */
  trackCount: number;
  /** Called with the full library after a scan finishes. */
  onScanned: (tracks: Track[]) => void;
};

/**
 * Top bar: shows the library size and a button to pick a music folder and scan it.
 * Scanning only analyzes files that are not in the library yet, so rescanning a folder is cheap.
 */
export function LibraryBar({ trackCount, onScanned }: Props): React.JSX.Element {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseFolder = async (): Promise<void> => {
    setError(null);
    const folder = await window.crate.pickFolder();
    if (!folder) return; // the user cancelled the dialog

    setScanning(true);
    try {
      const tracks = await window.crate.scanFolder(folder);
      onScanned(tracks);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className={styles.library}>
      <span className="muted">{scanning ? 'Scanning…' : `${trackCount} tracks`}</span>
      <button onClick={chooseFolder} disabled={scanning}>
        {trackCount === 0 ? 'Choose music folder' : 'Add folder'}
      </button>
      {error && <p className="error">Scan failed: {error}</p>}
    </div>
  );
}
