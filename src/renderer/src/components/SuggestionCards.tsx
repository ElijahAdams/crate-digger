import type { SuggestionResult, Track } from '../../../core/types';
import Cover from './Cover';
import KeyPill from './KeyPill';
import styles from './SuggestionCards.module.css';

type Props = {
  /** The picks, or undefined while the model is thinking. */
  result?: SuggestionResult;
  /** Called when the DJ plays one of the suggestions. */
  onPlay: (track: Track) => void;
};

/** The suggested next tracks, best first, each with the reason it was picked. */
const SuggestionCards = ({ result, onPlay }: Props): React.JSX.Element => {
  if (result && result.picks.length === 0) {
    return <p className={styles.empty}>No compatible tracks in your library for this one.</p>;
  }

  return (
    <section>
      <div className={styles.sectionHead}>
        <h2>Up next</h2>
        {result && (
          <span className={`${styles.badge} ${styles[result.source]}`}>
            {result.source === 'model' ? 'AI picks' : 'Score only'}
          </span>
        )}
      </div>
      <ol className={styles.cards}>
        {result
          ? result.picks.map(({ track, reason }, i) => (
              <li key={track.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <Cover trackId={track.id} size={56} className={styles.cover} />
                  <div className="track-text">
                    <span className="title">{track.title}</span>
                    <span className="artist">{track.artist || 'Unknown artist'}</span>
                  </div>
                  <span className={styles.rank}>{i + 1}</span>
                </div>
                <div className="pills">
                  <span className="pill">{Math.round(track.bpm)} BPM</span>
                  <KeyPill camelot={track.key} />
                </div>
                <p className={styles.reason}>{reason}</p>
                <button className="primary" onClick={() => onPlay(track)}>
                  Play next
                </button>
              </li>
            ))
          : // Placeholder cards with the same shape, so the layout doesn't jump when picks arrive
            [0, 1, 2].map((i) => <li key={i} className={`${styles.card} ${styles.skeleton}`} />)}
      </ol>
    </section>
  );
};

export default SuggestionCards;
