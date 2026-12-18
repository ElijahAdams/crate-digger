import { useState } from 'react';

type Props = {
  trackId: string;
  /** Width and height in pixels. */
  size: number;
};

/** A track's cover art, or a plain note symbol when the file has none. */
const Cover = ({ trackId, size }: Props): React.JSX.Element => {
  const [missing, setMissing] = useState(false);

  if (missing) return <span style={{ display: 'inline-block', width: size }}>♪</span>;
  return (
    <img
      src={`cover://${trackId}`}
      width={size}
      height={size}
      alt=""
      onError={() => setMissing(true)} // 404 from main = no embedded art
    />
  );
};

export default Cover;
