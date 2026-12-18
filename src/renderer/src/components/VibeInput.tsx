import { useState } from 'react';
import styles from './VibeInput.module.css';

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
  const [customOpen, setCustomOpen] = useState(false); // text box in tiny windows

  return (
    <div className={`${styles.vibe} ${customOpen ? styles.customOpen : ''}`}>
      <div className={styles.vibeRow}>
        <input
          value={vibe}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onApply(vibe)}
          placeholder="Steer the next pick, e.g. darker, more vocals…"
        />
        <button onClick={() => onApply(vibe)}>Ask again</button>
      </div>
      <div className={styles.chips}>
        {CHIPS.map((chip) => (
          <button
            key={chip}
            className={`${styles.chip} ${vibe === chip ? styles.active : ''}`}
            onClick={() => {
              onChange(chip);
              onApply(chip);
            }}
          >
            {chip}
          </button>
        ))}
        {/* Only shown in tiny windows, where the text box is hidden until asked for */}
        <button
          className={`${styles.chip} ${styles.customToggle}`}
          onClick={() => setCustomOpen((o) => !o)}
        >
          {customOpen ? '✕' : '✎ custom'}
        </button>
      </div>
    </div>
  );
};

export default VibeInput;
