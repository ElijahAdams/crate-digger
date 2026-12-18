import { useEffect, useState } from 'react';
import styles from './ApiKeySetting.module.css';

/**
 * Lets the user enter their own Anthropic API key. Shows the input when no key is saved,
 * otherwise a "Change key" button. The page only sends the key; it never reads it back.
 */
const ApiKeySetting = (): React.JSX.Element => {
  const [hasKey, setHasKey] = useState(false);
  const [editing, setEditing] = useState(false);
  const [key, setKey] = useState('');

  useEffect(() => {
    window.crate.hasApiKey().then(setHasKey);
  }, []);

  const save = async (): Promise<void> => {
    await window.crate.setApiKey(key);
    setKey(''); // don't keep the key in page memory
    setHasKey(true);
    setEditing(false);
  };

  if (hasKey && !editing) {
    return (
      <button className="ghost" onClick={() => setEditing(true)}>
        API key ✓
      </button>
    );
  }

  return (
    <form
      className={styles.apiKey}
      onSubmit={(e) => {
        e.preventDefault(); // stay on the page instead of reloading it
        save();
      }}
    >
      <input
        type="password"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder="Anthropic API key"
        autoFocus={editing}
      />
      <button type="submit" disabled={!key.trim()}>
        Save
      </button>
      {hasKey && (
        <button type="button" className="ghost" onClick={() => setEditing(false)}>
          Cancel
        </button>
      )}
    </form>
  );
};

export default ApiKeySetting;
