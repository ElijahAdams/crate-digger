/** Quick vibes the DJ can pick with one click. */
const CHIPS = ['go darker', 'build it up', 'cool it down', 'keep them dancing'];

type Props = {
  vibe: string;
  onChange: (vibe: string) => void;
  /** Asks again for the current track with this vibe. */
  onApply: (vibe: string) => void;
};

/** Free-text vibe plus one-click chips. A chip sets the vibe and asks again right away. */
const VibeInput = ({ vibe, onChange, onApply }: Props): React.JSX.Element => {
  return (
    <div>
      <input
        value={vibe}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onApply(vibe)}
        placeholder="vibe, e.g. go darker"
      />
      <button onClick={() => onApply(vibe)}>Ask again</button>
      {CHIPS.map((chip) => (
        <button
          key={chip}
          onClick={() => {
            onChange(chip);
            onApply(chip);
          }}
        >
          {chip}
        </button>
      ))}
    </div>
  );
};

export default VibeInput;
