type Props = {
  /** Files finished so far. */
  done: number;
  /** Files in the folder. */
  total: number;
};

/** Shows how far the library scan has got, e.g. "Scanning 12 / 192". */
const ProgressBar = ({ done, total }: Props): React.JSX.Element => {
  return (
    <div>
      <progress value={done} max={total} /> Scanning {done} / {total}
    </div>
  );
};

export default ProgressBar;
