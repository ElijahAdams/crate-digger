import type { SuggestionResult, Track } from '../../../core/types';
import Cover from './Cover';

type Props = {
  result: SuggestionResult;
  /** Called when the DJ plays one of the suggestions. */
  onPlay: (track: Track) => void;
};

/** The suggested next tracks, best first, each with the reason it was picked. */
const SuggestionCards = ({ result, onPlay }: Props): React.JSX.Element => {
  if (result.picks.length === 0) return <p>No compatible tracks in your library.</p>;

  return (
    <section>
      <h2>Up next {result.source === 'score' && '(score only)'}</h2>
      <ol>
        {result.picks.map(({ track, reason }) => (
          <li key={track.id}>
            <Cover trackId={track.id} size={40} />{' '}
            <strong>
              {track.artist || 'Unknown'} - {track.title}
            </strong>{' '}
            ({track.bpm} BPM, {track.key ?? '?'})<p>{reason}</p>
            <button onClick={() => onPlay(track)}>Play this</button>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default SuggestionCards;
