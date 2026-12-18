import { useEffect, useState } from 'react';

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

  if (hasKey && !editing) return <button onClick={() => setEditing(true)}>Change API key</button>;

  return (
    <div>
      <input
        type="password"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder="Anthropic API key"
      />
      <button onClick={save} disabled={!key.trim()}>
        Save key
      </button>
    </div>
  );
};

export default ApiKeySetting;
