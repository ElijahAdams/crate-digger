import type { Camelot } from '../../../core/types';

/**
 * A Camelot key badge, colored by its position on the wheel (like DJ software does),
 * so compatible keys (neighbors on the wheel) get similar colors.
 */
const KeyPill = ({ camelot }: { camelot?: Camelot }): React.JSX.Element => {
  if (!camelot) return <span className="pill">?</span>;
  const hue = (parseInt(camelot) - 1) * 30; // 12 positions around a 360° color wheel
  return (
    <span
      className="pill key"
      style={{ color: `hsl(${hue} 85% 72%)`, background: `hsl(${hue} 70% 45% / 0.18)` }}
    >
      {camelot}
    </span>
  );
};

export default KeyPill;
