import { useState } from 'react';
import styles from './Cover.module.css';

type Props = {
  trackId: string;
  /** Width and height in pixels. */
  size: number;
  /** Extra class from the parent, e.g. to resize the cover in small windows. */
  className?: string;
};

/** A track's cover art, or a note symbol on a tinted square when the file has none. */
const Cover = ({ trackId, size, className = '' }: Props): React.JSX.Element => {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <span
        className={`${styles.cover} ${styles.placeholder} ${className}`}
        style={{ width: size, height: size }}
      >
        ♪
      </span>
    );
  }
  return (
    <img
      className={`${styles.cover} ${className}`}
      src={`cover://${trackId}`}
      width={size}
      height={size}
      alt=""
      onError={() => setMissing(true)} // 404 from main = no embedded art
    />
  );
};

export default Cover;
